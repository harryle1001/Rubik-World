# ĐỒNG BỘ ĐỒ HOẠ TOÀN ĐẢO (v86 · Vòng 1)

Kiểm tra toàn bộ **61 điểm** (37 khu Flow/v46, 15 khu v47/v65b/v65c/hải cảng, 6 sinh cảnh tự nhiên `v83n`, 3 điểm đảo chung) qua 4 mùa `v86lDat(0/28/56/84)` × 2 khung giờ (`09:00`, `21:00`) trên GPU D3D11 (`390×844` DPR×2). Ảnh kiểm chứng lưu ngoài repo tại thư mục `ket_qua/collages/`.

## 1. Lỗi lõi engine & GPU đã sửa bằng code

| Hệ thống | Tệp · vị trí | Lỗi trước khi sửa | Sửa bằng code |
|---|---|---|---|
| Nền ô `v84w` + `V72P.pool` | [v84w-ground.js](../../js/ext/v84w-ground.js#L187-L191) | `V72P.pool` tái sử dụng canvas còn giữ `c._v84w = 1` trong khi `v84w` đã ẩn nền cũ (`globalAlpha = 0`), làm cả ô thành màu xanh tím rỗng `#12182b`. | Reset `g.canvas._v84w = 0` mỗi lần `v46Paint` outer chạy trên canvas mới/tái sử dụng. |
| Lịch 4 mùa `v86l` + `v49r` | [v86l-lich.js](../../js/ext/v86l-lich.js#L48) | `v86lEpMua()` gọi `setSeason(m, true)` khiến `v49-randomsky.js` (`if(auto) s = v49rDaySeason()`) ghi đè ngược về mùa ngẫu nhiên. | Đổi thành `setSeason(m, false)` để `v86lDat(0/28/56/84)` chuyển đúng 4 mùa `xuan/ha/thu/dong`. |
| Đường ghép 1px giữa ô nền | [v74r-perf.js](../../js/ext/v74r-perf.js#L32), [bake.js](../../js/ext/v46/bake.js#L126) | Vẽ ô 512×512 ở zoom lẻ (`0.72` / `0.56`) với kích thước đúng `span` làm hở đường nứt tối 1px. | Vẽ `span + 1, span + 1` ở cả `v74r` và `v46DrawGround`. |
| GPU readback `v80a` | [v80a-art.js](../../js/ext/v80a-art.js#L12-L35) | `v80aStrip()` gọi `getImageData` 8 lần/ô trực tiếp lên `V46T.L0`/`L1` (không `willReadFrequently`), đẩy ô nền cache về CPU software. | Thêm pool nháp `V80A.rwPool` (`{willReadFrequently:true}`), xử lý dải trên bản nháp rồi vẽ lại 1 lần vào tile GPU ở `v80aFinish`. |
| Lọc mùa & đèn đêm Flow | [v83f-flow.js](../../js/ext/v83f-flow.js#L16-L85) | Vật/nhà Flow không đổi tông mùa Thu/Đông và không phát sáng cửa sổ lúc `21:00`. | Cache sheet theo mùa (`thu` hổ phách, `dong` sương lam — không `ctx.filter` mỗi khung); quét kính cửa sổ 1 lần (`V83F.winSpr`) + `V81L.setLights('v83f', ...)` & `v83fNightPass`. |
| Loại trừ cây/rào khỏi `V83F.khu` | [bake.js](../../js/ext/v46/bake.js#L6-L19), [v78w-deco.js](../../js/ext/v78w-deco.js#L37), [v64s-core.js](../../js/ext/v64s-core.js#L73-L132) | Cây `v46Deco`, đồ `v78wd` và rào tròn `V64S.fence` mọc xuyên qua `vuon-thu`, `market`, `culture`, `busstop`, `cho-dem`, `thu-vien`, `be-boi`, `playground`, `nong-trai-dao`. | Đưa các hình chữ nhật `V83F.khu` vào vùng cấm ở cả 3 bộ rải & hàng rào `V64S.fence`. |

## 2. Bảng kiểm tra từng khu · vật · lỗi · cách xử lý

| Khu | Vật / thành phần | Lỗi phát hiện | Trạng thái |
|---|---|---|---|
| `rubik` | Bàn giáo viên cũ `desk(196,116)` | Trùng chồng lên Flow `ban-giao-vien-rubik` | **Sửa code** (`map.js`: ẩn bàn GV cũ khi có Flow) |
| `chess` | `tu-co`, `ban-co-da`, `ban-co-go-2-ghe`, `ghe-dau` | Tỉ lệ `s:0.618` quá bé (ghế 8×10px) so với bàn cờ tương tác | **Sửa code** (`v83f-d-truong.js`: tăng `s:1` / `1.272`, giữ nguyên 5 bàn `CHESS_T`) |
| `music` | Piano, trống, guitar, loa, micro cũ | Vẽ đè sau Flow `dan-piano`, `bo-trong`, `guitar`, `cap-loa`, `chan-micro` | **Sửa code** (`map.js`: ẩn nhạc cụ sân khấu cũ khi có Flow) |
| `hall` | 20 ghế băng + bục/rèm sân khấu cũ | Chồng lên `cum-ghe-khan-gia`, `san-khau-man-do`, `buc-phat-bieu` | **Sửa code** (`map.js`: ẩn sân khấu/ghế cũ, giữ ánh sáng `concert` + căn tin) |
| `rubikyard` | Khối Rubik xám cũ `220,610`, `v45MiniCube`, 6 hộp `RY_SPOTS` | Trùng với `rubik-khong-lo` & cụm bàn tròn Flow | **Sửa code** (`map.js`, `v45-rubikchess.js`, `v65a-yards.js` ẩn bản cũ; `rubik-khong-lo` `s:1`) |
| `office` | Tủ xám/chồng giấy/cây cũ; `sofa`, `ke-sach`, `ban-may-tinh`; `dien-thoai`/`coc` | Trùng đồ cũ; đồ Flow bé (`s:0.618`); đồ trên bàn che chữ `Cô Ngọc`/`Cô Lai` | **Sửa code** (`map.js` ẩn đồ thừa cũ; tăng `s:1`; dời đồ trên bàn xuống `v:.59`) |
| `attend` | Cờ `FLAG` cũ; `trong-truong`; `bang-trang-chan`, `balo`, `bien-chi-duong`; `attend/cot-co` | Trùng cột cờ; trống che chữ `ĐIỂM DANH`; 5 món tràn ngoài biên; `cot-co` gốc dính lỗi cắt | **Sửa code** (`map.js` ẩn `FLAG`; dời gọn vào biên `u∈[0.04..0.96], v≤0.96`; giữ tạm `cot-co {tu:'hall'}` + ghi cần vẽ lại `attend/cot-co`) |
| `elec` | Robot di động + bàn cũ `1925,98`; `bang-mach-treo`; cụm `mo-han`/`dong-co` | Robot cũ đè Flow `robot`; bảng mạch chạm bảng phấn; 6 dụng cụ đặt trên sàn `u:0.77..0.90` | **Sửa code** (`map.js` ẩn bàn robot cũ; chỉnh bảng mạch tránh bảng phấn; dời 6 dụng cụ lên bàn số 6 `u:0.58..0.69`) |
| `field` | `ghe-du-bi-co-mai` (`0.35,0.04`) | Che mất bảng tỉ số `ĐỎ 0 - 0 XANH` | **Sửa code** (`v83f-d-thethao.js`: dời về `u:0.30, v:0.06` và `ao-tap` sang `u:0.36`) |
| `bpad` | 3 khinh khí cầu bay `zoneSprites`; `bpad/bai-phong` | 3 bóng cũ đè lên bóng Flow; `bai-phong` khuyết viền cắt | **Sửa code** (`farm-zones.js` ẩn 3 bóng cũ) + **Cần vẽ** (`bpad/bai-phong`) |
| `skate` | Dốc halfpipe, funbox, chữ `SKATE`, `rail` cũ; `ghe-bang`; `tuong-graffiti`, `hop-truot` | Chồng đè với Flow `doc-half-pipe`, `doc-nhay`, `thanh-ray`; ghế bé 18×13px | **Sửa code** (`v65b-ground.js`, `v65b-build.js` ẩn đồ cũ trên mặt sân bê tông; ghế `s:1.618`) + **Cần vẽ** (`tuong-graffiti`, `hop-truot`) |
| `patin` | `san-patin-cong-bong-bay`, `quay-thue-giay-loa-tu` | Đặt giữa sân đè đảo hoa trung tâm | **Sửa code** (`v83f-d-thethao.js`: dời cổng vòm lên lối vào `(.50,.18)`, quầy lên `(.18,.18, s:1)`) |
| `basket` | Bảng rổ cũ (`v65b` + `farm-zones.js`); `khan-dai-thap`, `ghe-bang` | Hai bảng rổ chồng nhau; khán đài `0.618` bé (29×19px) | **Sửa code** (`v65b-build.js`, `farm-zones.js` ẩn rổ cũ; khán đài `s:1.272`, ghế `s:1`) |
| `ski` | 9 cây thông CC0, lều tuyết/nhà gỗ/người tuyết `v65b`; `cay-thong-tuyet`; `cap-treo` | Trùng 2 bộ cây & nhà; thông Flow ngắn hơn người; `cap-treo` đứt cáp | **Sửa code** (`v65b-build.js` ẩn bộ trùng cũ; thông `s:1.618` né cáp `u:0.04`, nhà `1.272`, người tuyết `1`) + **Cần vẽ** (`ski/cap-treo`) |
| `giantchess` | Dải cây/đèn/ghế trái `v65aBuildBoard`; hàng đáy `v:.98` | Cây cũ chồng vào quân cờ cây; hàng đáy đè chữ toạ độ `a..h` & biển khu | **Sửa code** (`v65a-yards.js` ẩn dải trái; dời hàng đáy ra 2 mép trái/phải, ghế `s:1.272`) |
| `rubikpark` | Tượng cũ `v45Statue` (`THE RUBIK SCHOOL`); `rubik-khong-lo-tren-be`, `dai-phun-nuoc-2`, `cong-hoa-nho`, `ghe-bang` | Hai tượng đài Rubik; tượng Flow bị đẩy ra góc; ghế/cổng nhỏ `20px` | **Sửa code** (`v45-rubikchess.js` ẩn tượng cũ; đưa `rubik-khong-lo-tren-be` về tâm `(.50,.46, s:1.272)`, ghế/cổng `s:1.272`) |
| `pond` | Cây/đèn/ghế/bụi CC0 trong `v65cLayout`; `pond/cau-go-cong` | Cây/ghế CC0 trùng lên cây liễu & ghế xếp Flow; `cau-go-cong` dính mạn thuyền | **Sửa code** (`v65c-props.js` ẩn đồ CC0 `pond`) + **Cần vẽ** (`pond/cau-go-cong`) |
| `flowerfield` | 2 bù nhìn CC0 `v65cLayout`; `xeng` (`0.68,0.98`) | Trùng 2 bù nhìn; `xeng` chìm hoàn toàn dưới `coi-xay-gio` (`0.70,0.98`) | **Sửa code** (`v65c-props.js` ẩn bù nhìn cũ; dời `xeng` sang `(.61,.98)`) |
| `art` | 4 giá vẽ trắng + hoạ sĩ cũ (`farm-zones.js`) | Chồng 2 lớp giá vẽ tại sân | **Sửa code** (`farm-zones.js` ẩn giá vẽ cũ khi có Flow) |
| `farm` | `chuong-do`, `chuong-ga`, `luong-ca-chua`, `bo-sua`; `xeng`, `cuoc` | Chồng vào mái `Nhà nông trại` & rào chuồng; luống cà chua `-0.03` cắt lề; thiếu ảnh sạch xẻng/cuốc | **Sửa code** (`v83f-d-thiennhien.js` dời cụm chuồng/bò xuống bãi cỏ trống `.43..60`, luống về `u:0.03`) + **Cần vẽ** (`farm/xeng`, `cuoc`) |
| `garden` | `cong-tre`, `bao-dat`; cụm viền ngoài | Bố cục sân ngoài rào `u/v > 1` ổn trên nền đảo; 2 món hỏng bị bỏ từ trước | **Ổn định** + **Cần vẽ** (`garden/cong-tre`, `bao-dat`) |
| `picnic` | `vong-hai-cay` (`0.618`), `dieu` (`-.02`), `bep-bbq` (`1.02`) | Võng bé, 2 món hơi lệch khung | **Sửa code** (`v83f-d-thiennhien.js`: võng `s:1`, `dieu` `v:.06`, `bep-bbq` `u:.98`) |
| `lotus` | Nền ô rỗng `#12182b`; `ca-chep`, `non-la` | Lỗi tái sử dụng tile `_v84w`; 2 món cắt hỏng | **Sửa code** (`v84w` hết ô rỗng) + **Cần vẽ** (`lotus/ca-chep`, `non-la`) |
| `lake`, `dalat`, `playground`, `thu-vien`, `nha-cay` | Bố cục Flow + `nha-go` | Bị lỗi ô nền rỗng + thông mọc trong khu; `nha-cay/cay-lon-phu` cắt mép | **Sửa code** (`v84w`, vùng cấm `v46Deco`/`v78wd`) + **Cần vẽ** (`nha-cay/cay-lon-phu`) |
| `houses` | `cay-xanh`, `sao-phoi-do` | Cây hơi thấp (42px); sào phơi chạm chữ `Nhà Khải Bình` | **Sửa code** (`v83f-d-thiennhien.js`: cây `s:1.272`, sào phơi lên `(.17,.79)`) |
| `market` | Cả khu (`2600,-280`, 420×260) | Trùng **290×260px** lên `nong-trai-dao` + cây `v46Deco` mọc xuyên sạp | **Sửa code** (`v83f-d-moi.js`: dời về `(3200,-440)` kiểm đạt `v83fTrong()`; cấm cây mọc vào khu) |
| `busstop`, `culture` | Nền ô & tỉ lệ ghế/bồn cây | Bị cây/bụi mọc vào khu; `ghe-dau-go`, `bon-cay` nhỏ; thiếu đèn đêm | **Sửa code** (cấm cây mọc vào khu, tăng `s:1.272`, cửa sổ & đèn lồng `culture` sáng ấm lúc 21:00) |
| `be-boi`, `cho-dem`, `vuon-thu` | Ô nền, `be-boi-chinh`, `ghe-dau-go`, rào trường | Ô nền rỗng; bể bơi hơi bé; `V64S.fence` đi sát/cắt ngang `vuon-thu` | **Sửa code** (`v64s-core.js` khoét rào `vuon-thu`; `be-boi-chinh` `s:2.0`, chỉnh cầu thang/ván nhảy; `ghe-dau-go` `s:1.272`) |
| `san-bay-giay` | `tham-picnic-do`; `ghe-xep-vai` | Thiếu `{nen:1}` làm nhân vật xếp lớp sai với thảm; `ghe-xep-vai` hỏng nền | **Sửa code** (`v83f-d-moi2.js`: thêm `nen:1`) + **Cần vẽ** (`san-bay-giay/ghe-xep-vai`) |
| `nong-trai-dao` | 26 món `v85-cay` / `v85-vatnuoi` + luống/chuồng/cây ăn quả | **Thiếu toàn bộ 2 atlas `v85-cay`, `v85-vatnuoi`** trong `atlas.json` → không hiện vật trang trí Flow, luống/chuồng dùng hình code `v85f` | **Cần vẽ Flow (Ưu tiên #1)** — xem bảng §3 |
| 14 khu `v65b`/`v65c`/`harbor` + `bio-*` | `library`, `zen`, `stadium`, `pool`, `archery`, `gym`, `arena`, `kart`, `academy`, `shopst`, `hall2p`, `plaza`, `pstreet`, `botanic`, `harbor` | Chưa có bộ sprite Flow riêng (`v65b`/`v65c`/`v81b`/`v83n` hiện đồng bộ nét 32 màu); `bio-*` đã sửa hết ô nền rỗng & đường nối ô 1px | **Giữ ổn định** (nhóm vẽ Flow dài hạn ở §3 P2) |

## 3. Danh sách CẦN VẼ FLOW (xếp theo độ ưu tiên)

### P0 — Thiếu trực tiếp trong dữ liệu đang chạy (`v85f` / `v83f`)
1. **Atlas `assets/art-v83/v85-cay.png`** (`nong-trai-dao`, 7 sprite đang khai báo nhưng trống):
   - `cong-go` (cổng gỗ chào nông trại, ~64×56px)
   - `bien-ten` (biển gỗ khu ruộng / vườn cây, ~40×36px)
   - `bu-nhin` (bù nhìn rơm đội nón lá, ~32×48px)
   - `xe-cut-kit` (xe cút kít gỗ chở nông sản, ~36×28px)
   - `binh-tuoi` (bình tưới cây đồng/sắt xanh, ~24×24px)
   - `ro-thu-hoach` (rổ mây đựng rau quả thu hoạch, ~28×24px)
   - `hang-rao-go` (đoạn hàng rào gỗ mộc, ~44×28px)
2. **Atlas `assets/art-v83/v85-vatnuoi.png`** (`nong-trai-dao`, 6 sprite + 7 loài thú đang dùng hình fallback `v85f`):
   - Props: `bien-ten`, `hang-rao-go`, `mang-an`, `chuong-ga`, `dong-rom`, `thung-ong`
   - Nên bổ sung thêm sprite cây ăn quả & hoa màu `v85f` (`hat-mam`, `cay-non`, `rau-chin`, `cay-cam`, `cay-xoai`, `cay-tao`, `cay-dao`) để thay hình vuông code trên 5 ruộng + 13 hố cây.

### P1 — Sprite hỏng đã phải loại bỏ tạm trong các khu Flow hiện có (15 món)
1. `attend/cot-co` (đang phải mượn `hall/cot-co` — bản cũ dính nửa trống trường)
2. `pond/cau-go-cong` (cầu gỗ cong hồ câu — bản cũ dính mũi thuyền)
3. `ski/cap-treo` (cabin cáp treo — bản cũ đứt cáp)
4. `nha-cay/cay-lon-phu` (tán cây lớn phụ trên nhà cây — bản cũ cắt cụt mép)
5. `bpad/bai-phong` (bệ đá phóng khinh khí cầu — bản cũ khuyết viền)
6. `skate/tuong-graffiti` (tường vẽ graffiti sân ván — bản cũ dính dốc cam)
7. `skate/hop-truot` (funbox gỗ/kim loại — bản cũ cắt nhầm đầu người)
8. `san-bay-giay/ghe-xep-vai` (ghế xếp vải dã ngoại — bản cũ mất chi tiết nền sáng)
9. `chess/gian-go-pergola` (giàn gỗ dây leo ngoài trời — nếu mở rộng sân cờ ngoài)
10. `farm/xeng` & `farm/cuoc` (dụng cụ nông trại sạch bóng viền)
11. `garden/cong-tre` & `garden/bao-dat` (bị hở sáng nền khi tách)
12. `lotus/ca-chep` & `lotus/non-la` (mất chi tiết mảnh khi tách nền)

### P2 — Các khu lớn đang dùng đồ hoạ `v81b`/`v65b`/`v65c` (chưa có atlas Flow riêng, ưu tiên theo lưu lượng ghé thăm)
- Nhóm trung tâm / phố mua sắm: `shopst`, `pstreet`, `plaza`, `library`, `academy`
- Nhóm thể thao & thiên nhiên lớn: `stadium`, `kart`, `pool`, `zen`, `botanic`, `harbor`
