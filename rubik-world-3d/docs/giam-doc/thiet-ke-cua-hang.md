# Thiết kế lại toàn bộ hàng trong cửa hàng — quyết định của Giám đốc thiết kế

Ngày 2026-12-05. Phạm vi: mọi món bán trong `economy/catalog.js` (tab wear · ride · pet). Chỉ là bản thiết kế, chưa sửa code.
Giữ nguyên **id, giá, slot/kind** (dữ liệu người chơi không vỡ). Được đổi **tên, mô tả, icon**.

## Nguyên tắc chung

1. **Một món một hình khối.** Hai món cùng ô không được chung khung hình, chỉ khác màu. Nhìn bóng đen (silhouette) ở 96 px vẫn phân biệt được.
2. **Đồ đeo trên VRM thì dựng bằng code**, theo cách `vrm-outfit.js` đang làm (lưới skin theo xương VRM, đo dáng từ chính thân nhân vật, 2 vật liệu MToon A/T + màu đỉnh). Không có model CC0 nào khớp xương VRoid và dáng người anime, nên không lấy model ngoài cho áo, mũ, kính, khăn, giày, ba lô.
   - Mỗi món là một hàm dựng riêng, nhận `(ctx đo dáng, S, bảng xương)` và nối vào lưới A/T. Đeo thêm món nào cũng **không thêm draw call** vì nằm chung lưới với bộ đồ. Nếu cần tách lưới (ba lô, giày), mỗi món tối đa 2 draw call (lưới + viền).
   - Áo choàng mua **thay** áo đồng phục nhà (ẩn áo đồng phục), không mặc chồng hai lớp: đỡ tam giác, không xuyên vải.
   - Giày mua **ẩn lưới giày VRM** (`vrmKind === 'shoes'`) và gắn giày mới vào `leftFoot`/`rightFoot` (thêm `leftToes`/`rightToes` nếu có).
3. **Phương tiện và vật cầm tay không gắn xương** (chổi) cũng dựng bằng code theo mẫu `loot-art.js`: các `part()` gộp lại thành 1 lưới màu đỉnh + 1 viền = 2 draw call. Riêng *Chổi bay gỗ sồi* giữ model CC0 đã có.
4. **Màu chỉ lấy từ PAL** (`sample/palette.js`). Ký hiệu trong bảng: `rubikR` = màu gốc; `rubikR×0.618` = `shade('rubikR', 0.618)` (tối hơn); `rubikR×1.618` = sáng hơn; `a→b 0.38` = `C(a).lerp(C(b), 0.38)` như trong loot-art.js. PAL không có tím: tím pha từ `ink→flowerPink` hoặc `ink→rubikB`.
5. **Số đo theo φ.** H = chiều cao nhân vật (≈ 1,6 m · S). Các mức dùng: H/φ⁴ ≈ 0,233 · H/φ⁵ ≈ 0,144 · H/φ⁶ ≈ 0,089 · H/φ⁷ ≈ 0,055 · H/φ⁸ ≈ 0,034 m. Số múi/sọc/tua theo Fibonacci (3, 5, 8, 13, 21).
6. **Ngân sách điện thoại:** đồ đeo ≤ 1.300 tam giác/món (đa số nhắm 300–900), chổi ≤ 1.300, ≤ 2 draw call/món. Viền toon chỉ làm cho khối ngoài cùng.
7. **💎 kim cương chỉ đẹp hơn, không mạnh hơn.** Món 💎 có thêm chi tiết lấp lánh (ánh phát sáng nhẹ `emissive` ≤ 1/φ⁴, pha lê), không thêm tốc độ, sức chứa hay bất kỳ chỉ số nào.
8. **Nét Việt Nam và an toàn bản quyền:** nón lá, áo tơi, poncho thổ cẩm, gùi, guốc mộc, chổi tre, khăn rằn. Không dùng áo chùng đen có huy hiệu nhà, mũ phân loại biết nói, khăn sọc hai màu kiểu trường phù thuỷ trong truyện, không dùng tia chớp trên trán, không có cán chổi kiểu "Nimbus/Firebolt".
9. **Biểu tượng chụp từ chính model** (`lootIcon` như loot-art.js, 96 px) thay emoji. Hình trong cửa hàng giống hệt hình trên người.
10. **Thứ tự dựng:** chổi 5 món → mũ 3 → giày 3 → ba lô 3 → áo choàng 7 (khó nhất, cần SpringBone) → kính, khăn. Mỗi đợt chụp ảnh nhân vật trước/sau/nghiêng 3/4 và đo `renderer.info`.

---

## A. Đồ mặc — Áo choàng (slot `cape`, gắn: lưới skin theo upperChest/chest/spine/hips/đùi/tay, vạt dài dùng SpringBone)

Các mức dài: **ngang hông** (hips.y) · **giữa đùi** (lerp hips→gối 1/φ) · **gối** · **mắt cá** (gấu áo đồng phục hiện tại = lerp gối→mắt cá 1/φ).

| id | tên mới | kiểu dáng (khác hẳn nhau) | màu PAL | gắn | nguồn | ~tam giác |
|---|---|---|---|---|---|---|
| cape-do | **Áo choàng Múa Lân** | Áo choàng ngắn trùm vai, dài **ngang hông**. Gấu cắt **5 múi tròn** như vảy. Vai có **2 chùm lông xù** (mỗi chùm 3 khối icosa nhỏ). Viền gấu là dải đồng nhỏ. Cổ buộc nơ, 2 đuôi nơ dài H/φ⁶. Không có vạt sau rời nên **không cần SpringBone**. | thân `rubikR`, lót `rubikR×0.618`, lông `flowerWhite`, viền + nơ `brass` | upperChest, vai (leftUpperArm/rightUpperArm 0,38) | code | ~620 |
| cape-lam | **Áo choàng Thiên Văn** | Áo choàng **dài tới mắt cá**, rộng vạt. **Cổ đứng cao** (cao H/φ⁶) xoè 2 cánh nhọn sau gáy. Rải **13 chấm sao** (bát diện dẹt) trên vạt sau theo xoắn ốc φ. Gài trước bằng 1 khoá trăng lưỡi liềm. | thân `rubikB×0.382`, lót `glass`, sao + khoá `brass`, cổ `rubikB×0.618` | như áo đồng phục + 4 SpringBone vạt sau | code | ~1.150 |
| cape-luc | **Áo tơi lá** 🇻🇳 | Áo mưa lá của nông dân: **3 tầng lá chồng nhau** (vai → ngực → gối). Mỗi tầng là vành nón cụt, mép **răng cưa 21 tua** so le giữa các tầng. Cổ buộc dây gai. Dáng phồng hình chuông, không xẻ trước. | lá `meadow`, tầng giữa `meadow→sand 0.38`, gân tối `grassD`, dây `soil` | upperChest/spine/hips + 2 SpringBone tầng dưới | code | ~980 |
| cape-tim | **Áo choàng Mũ Tai Cáo** | Dài **giữa đùi**. **Mũ trùm hạ sau gáy** có **2 tai tam giác** (cao H/φ⁷), trong tai lót hồng. Trước ngực có **3 khuy sừng** (dạng trụ ngang) nối bằng dây. | thân `ink→flowerPink 0.38`, lót + tai trong `flowerPink`, khuy `stoneCreamL`, dây `woodD` | upperChest/neck (mũ trùm)/hips + 2 SpringBone | code | ~900 |
| cape-vang | **Poncho Thổ Cẩm** 🇻🇳 | Tấm vải **hình thoi** chui đầu, rủ **xuống ngang hông**, góc nhọn ở trước và sau. Hoa văn **dải trám** bằng màu đỉnh, 5 dải theo tỉ lệ 3:1:2:1:3. Mép có **21 tua rua**. Không tay áo, hai tay lộ dưới vạt. | nền `rubikY`, trám `rubikR` / `shutter` / `flowerWhite`, tua `rubikO` | upperChest + vai, mép vạt theo spine | code | ~760 |
| cape-den | **Áo choàng Cánh Đêm** | Vạt nối từ **cổ tay xuống hông**: giang tay thì xoè thành cánh. Gấu cắt **răng cưa 5 nhọn** mỗi bên (dáng cánh dơi tròn, dễ thương, không ma quái). Lót trong có **8 chấm sáng** như sao. Dài tới **gối**. | thân `iron`, lót `iron→rubikB 0.38`, chấm `lampGlow` (emissive 1/φ⁴) | upperChest + larm/lfore/rarm/rfore (trọng số nội suy) + hips | code | ~1.100 |
| cape-hong 💎 | **Áo choàng Pha Lê Bình Minh** | Áo **dài nhất, kéo vạt sau chấm đất** (đuôi H/φ⁵ sau gót). **3 lớp vạt xếp** so le như cánh hoa. Vai có **2 cầu vai pha lê** (bát diện). Gấu treo **8 hạt pha lê nhỏ** cách đều. Ánh hồng nhẹ. Chỉ đẹp hơn, không có chỉ số. | lớp ngoài `flowerPink`, lớp giữa `flowerPink→stoneCreamL 0.5`, lót `stoneCreamL`, pha lê `glass→flowerPink 0.38` (emissive 1/φ⁴) | như áo đồng phục + 4 SpringBone | code | ~1.280 |

Ghi chú: Kéo màu nhà ra khỏi áo choàng mua. Màu nhà vẫn thấy được qua cà vạt và khăn đồng phục. Người không mua áo choàng thì mặc áo đồng phục nhà như hiện nay.

## B. Đồ mặc — Mũ (slot `hat`, gắn xương `head`, đo đỉnh tóc `headTop` như mũ chóp hiện tại)

| id | tên mới | kiểu dáng | màu PAL | gắn | nguồn | ~tam giác |
|---|---|---|---|---|---|---|
| hat-tim | **Mũ chóp Sao Chổi** | Giữ mũ chóp nhọn hiện có nhưng **chóp gập 2 khúc**: khúc trên gập về sau, góc gập theo φ. Vành rộng H/φ⁴ · 0,9, mép vành uốn lượn 8 sóng. Dải mũ đính **1 ngôi sao 5 cánh** nổi. Treo **1 sao nhỏ** ở đỉnh chóp. | thân `ink→rubikB 0.38`, dải `brass`, sao `flowerYellow` | head | code | ~520 |
| hat-lam | **Nón lá** 🇻🇳 | Nón chóp **vành rộng bán kính H/φ⁴ ≈ 0,233 m**, cao bằng bán kính / φ ≈ 0,144 m. **16 vòng nan** làm bằng sọc màu đỉnh xen kẽ. **Quai lụa** dưới cằm. Nón đội hơi ngửa ra sau 0,1 rad để không che mặt khi camera nhìn từ trên xuống. | lá `sand→meadow 0.236`, nan `sand×0.618`, quai `rubikB` | head (quai: head, đầu dưới gần cằm) | code | ~420 |
| hat-do | **Mũ len Quả Bông Rubik** | **Mũ len tròn ôm đầu**, có **gấu lật** dày H/φ⁸. Gấu lật mang **6 ô màu Rubik**. Đỉnh có **quả bông to** (icosahedron chia 1, bán kính H/φ⁷), đung đưa bằng 1 SpringBone. | thân `rubikR`, gấu: `rubikR/G/B/Y/O/W`, bông `rubikW` | head + 1 SpringBone | code | ~560 |

## C. Đồ mặc — Kính (slot `glasses`, gắn `head`, vị trí mắt đo như code hiện tại; giữ giá trị `v` cũ)

| id | tên mới | kiểu dáng | màu PAL | gắn | nguồn | ~tam giác |
|---|---|---|---|---|---|---|
| glass-round (v:'round') | **Kính tròn Nhà Thiên Văn** | Giữ gọng **tròn mảnh** (14 đốt). Thêm **mắt kính trong mờ** (đĩa 12 cạnh, độ trong 0,38) và **dây đeo cổ** (đường cong 8 đốt từ càng kính xuống gáy). | gọng `brass`, kính `glass`, dây `woodD` | head (dây: head→neck) | code | ~300 |
| glass-square (v:'square') | **Kính phi công Cánh Diều** | Đổi hẳn sang **kính bảo hộ phi công**: 2 cốc kính **tròn dày** (ống trụ ngắn, sâu H/φ⁸) nối bằng cầu da. **Quai da vòng quanh đầu** bám theo đường tóc. Ăn khớp với máy bay và chổi bay. Icon mới 🥽. | cốc `brass`, kính `glass`, quai `soil×0.618` | head | code | ~640 |

## D. Đồ mặc — Khăn (slot `scarf`)

| id | tên mới | kiểu dáng | màu PAL | gắn | nguồn | ~tam giác |
|---|---|---|---|---|---|---|
| scarf-fibo | **Khăn sọc Fibonacci** (giữ) | Giữ khăn len quấn cổ, 2 đuôi và sọc 5:1:2:1:3 đã có (đặc trưng, có ý nghĩa học tập). Sửa: **màu cố định** thay cho màu nhà, để khác khăn đồng phục; thêm **2 SpringBone** cho đuôi khăn bay khi chạy. | sọc `rubikG` / `flowerWhite` / `rubikY` | upperChest + neck | code (sửa nhẹ) | ~700 |

Đề xuất thêm (không bắt buộc, id mới): **`scarf-ran` · Khăn rằn Nam Bộ** 🇻🇳. Khăn vuông gấp tam giác, buộc nút trước cổ, góc nhọn rủ sau lưng H/φ⁵. Ô caro 8×8 bằng màu đỉnh `ink` / `flowerWhite`. ~380 tam giác. Giá 🪙 21.

## E. Đồ mặc — Giày (slot `shoes`; ẩn lưới giày VRM, gắn leftFoot/rightFoot)

| id | tên mới | kiểu dáng | màu PAL | gắn | nguồn | ~tam giác (đôi) |
|---|---|---|---|---|---|---|
| shoe-do | **Giày chạy Cánh Gió** | Giày thể thao **đế dày** (cao H/φ⁸), mũi tròn, **3 dải dán** ngang mu. Gót có **cánh nhỏ 3 lông** (trang trí, không tăng tốc). | thân `rubikR`, đế `stoneCreamL`, dải `flowerWhite`, cánh `flowerWhite→glass 0.236` | leftFoot/rightFoot (+toes) | code | ~560 |
| shoe-lam | **Guốc mộc quai xanh** 🇻🇳 | **Đế gỗ khối** có gót vuông. **Quai bản to** chéo mu chân. Đi kèm **tất trắng** ôm bàn chân (thay phần chân bị ẩn). Tiếng bước "lóc cóc" là việc của âm thanh, có thể làm sau. | đế `wood`, cạnh đế `woodD`, quai `rubikB→glass 0.236`, tất `flowerWhite` | leftFoot/rightFoot | code | ~420 |
| shoe-vang | **Ủng vịt đi mưa** | **Ủng cao tới giữa ống chân** (H/φ⁵ trên mắt cá), miệng ủng có **gấu lật**. Mũi ủng có **2 mắt + mỏ vịt** nhỏ. Đế có rãnh. Dáng cao: nhìn bóng là phân biệt được ngay. | thân `rubikY`, gấu + mỏ `rubikO`, mắt `ink`, đế `iron` | leftFoot/rightFoot + leftLowerLeg/rightLowerLeg | code | ~780 |

## F. Đồ mặc — Ba lô (slot `pack`; lưới riêng gắn upperChest phía lưng như hiện tại; 2 draw call)

| id | tên mới | kiểu dáng | màu PAL | gắn | nguồn | ~tam giác |
|---|---|---|---|---|---|---|
| bag-cam | **Cặp táp học trò** 🇻🇳 | Cặp chữ nhật **dẹt, nằm ngang**. Rộng H/φ³ · 0,62 ≈ 0,23 m, cao = rộng/φ. **Nắp gập** phủ 1/φ mặt trước, **khoá cài đồng**, **quai xách** trên đỉnh, 2 quai đeo vai. Cạnh vát 1 nấc, không phải hộp trơn. | thân `rubikO`, nắp `rubikO×0.618`, khoá `brass`, quai `woodD` | upperChest (lưng) | code | ~380 |
| bag-xanh | **Gùi mây Tây Nguyên** 🇻🇳 | Gùi đan **hình nón cụt loe miệng**: đáy hẹp, miệng rộng gấp φ đáy, cao H/φ³ ≈ 0,38 m. Thân **8 vòng đan** xen màu. Miệng có vành tre, 2 quai vai bản dẹt. Trong miệng gùi thò ra **3 lá + 1 cuộn giấy** (gợi vật phẩm nhặt). | đan `wood` / `sand`, vành `woodD`, lá `leaf`, giấy `stoneCreamL` | upperChest (lưng, cao hơn cặp 0,05 · S) | code | ~720 |
| bag-pha-le 💎 | **Ba lô Vỏ Ốc Xà Cừ** | **Vỏ ốc xoắn** 4 vòng nhỏ dần theo 1/φ, dựng theo hàm `conch` của loot-art.js phóng to H/φ⁴. Miệng ốc quay ra ngoài, **viền ngọc trai**, quai pha lê. Ánh xà cừ = màu đỉnh chuyển dần 3 màu. Chỉ đẹp hơn: **sức chứa cặp không đổi**. | vỏ `sand→flowerPink 0.38` → `stoneCreamL` → `glass→flowerPink 0.5`, ngọc `flowerWhite` | upperChest (lưng) | code | ~900 |

---

## G. Phương tiện — Chổi bay (tab ride, kind `broom`; vật thể rời, không gắn xương; 2 draw call/chổi)

Chiều dài cán tất cả = φ m (1,618 m), trừ Chổi Tập Bay. Nhân vật ngồi ở vị trí SEAT cũ để không phải sửa `ride-pose.js`.

| id | tên mới | kiểu dáng | màu PAL | nguồn | ~tam giác |
|---|---|---|---|---|---|
| broom-tap | **Chổi Tập Bay** | Chổi **ngắn và mập** (cán 1,0 m, to gấp φ cán thường). Có **yên đệm tròn** ở chỗ ngồi. **2 bánh phụ thăng bằng** gắn hai bên đuôi (vòng xuyến, quay chậm khi bay). Bó lông chổi ngắn, buộc dây thừng đỏ. Nhìn là biết chổi cho người mới. | cán `wood×1.618`, yên `rubikO`, bánh phụ `rubikB` + trục `iron`, lông `meadow`, dây `rubikR` | code | ~640 |
| broom | **Chổi bay gỗ sồi** (giữ) | Chổi cổ điển: cán thẳng, bó lông dài có đai. **Giữ model CC0** `alley/broom.glb`. Bỏ cách pha màu trắng hiện nay, dùng màu gốc gỗ `wood`/`woodD` để thành chổi "chuẩn" mà các chổi khác so vào. | `wood`, đai `iron` | **CC0 có sẵn**: "Medieval Tools Pack" (System G6, OpenGameArt, CC0, đã ghi CREDITS.txt) | ~(giữ nguyên) |
| broom-tre | **Chổi Tre Gió Lộng** 🇻🇳 | Chổi tre quét sân: **cán tre có 5 đốt** (vòng gờ cách nhau theo dãy 1/φ). Đuôi là **bó que tre xoè dẹt hình quạt** (13 que, góc xoè 0,618 rad), buộc lạt tre 2 vòng. Bóng **phẳng như quạt**, khác bó tròn. | cán `grass→sand 0.38`, đốt `grassD`, que `sand×0.618`, lạt `soil` | code | ~700 |
| broom-vang | **Chổi Đuôi Én cán vàng** | Cán **đồng** có **tay nắm xoắn** (xoắn 3 vòng ở chỗ hai tay cầm). Mũi cán gắn **quả cầu đồng**. Lông chổi **tách đôi hình đuôi én**: 2 bó thuôn nhọn, choãi 0,38 rad. | cán `brass`, tay nắm `woodD`, lông `flowerYellow→sand 0.38` | code | ~760 |
| broom-sao | **Chổi Sao Băng** | Cán **sẫm màu trời đêm**, mũi gắn **ngôi sao 5 cánh phát sáng**. Lông chổi là **đuôi sao chổi**: hình nón dài thuôn, màu đỉnh chuyển từ xanh tới trắng ra đuôi. **1 sao nhỏ** bay vòng quanh đuôi (thay khối bát diện hiện tại). Giữ boost ×2 đúng như hiện tại; hình mới không thêm chỉ số. | cán `ink→rubikB 0.38`, sao `lampGlow` (emissive 1/φ), đuôi `rubikB` → `flowerWhite` | code | ~820 |

## H. Phương tiện khác — giữ hay đổi

| id | quyết định | lý do |
|---|---|---|
| bike-0 … bike-19 | **Giữ nguyên** | 20 kiểu đã khác nhau thật (bikes.js: xích lô, penny-farthing, tandem, xe tre, velomobile, xe một bánh…). Có nét Việt (xích lô). Đạt yêu cầu "mỗi thứ một kiểu". |
| ride-balloon | **Giữ** | Chỉ có 1 món. Hình riêng dựng bằng code (vehicles.js `makeBalloon`). |
| ride-plane | **Giữ** | "Bằng lái" dùng 3 máy bay cổ điển khác nhau ở sân bay (aircraft.js). |
| board-bac | **Giữ** | Ván bạc thiết kế nguyên bản (giọt nước, mặt gương), không trùng món nào. |

## I. Thú cưng (tab pet) — giữ model CC0, sửa nhỏ

| id | quyết định | nguồn | ghi chú |
|---|---|---|---|
| pet-meo | Giữ | Quaternius, CC0 (`animal-cat.glb`, có animation) | Đã là loài riêng. |
| pet-cun | Giữ | Quaternius, CC0 (`animal-shiba.glb`) | — |
| pet-cao | Giữ | Quaternius, CC0 (`animal-fox.glb`) | — |
| pet-ech | Giữ | Quaternius, CC0 (`animal-frog.glb`) | — |
| pet-cu | **Giữ model, sửa cách hiện** | OpenGameArt "Animal Figurines", CC0 (`alley/owl.glb`, 84 mặt) | Đổi màu tô `#8a6a48` sang `woodD→sand 0.38` (theo PAL). Thêm **nhún lên xuống + nghiêng khi lượn** bằng code, vì model tĩnh không có animation. |

Đề xuất thêm 3 thú cưng nét quê Việt (không bắt buộc, id mới). Model **đã có sẵn trong repo, CC0, đã ghi CREDITS** (`models/wild/`), không cần tải thêm:
`pet-heo` Heo con (`wild/pig.glb`, Quaternius Farm Animals) 🪙 21 · `pet-vit` Vịt con (`wild/duckling.glb`) 🪙 13 · `pet-ga` Gà con (`wild/chick.glb`, Quaternius Animals Pack) 🪙 13. Thu nhỏ cỡ thú cưng (0,3–0,45 m).

## J. Ý kiến về "nhân vật"

- **Không đổi kiểu nhân vật.** Người chơi luôn là VRM anime tự tạo (`vrm/creator.js`). Thêm kiểu nhân vật thứ hai sẽ phải làm lại toàn bộ đồ mặc cho bộ xương khác, tốn công gấp đôi mà trẻ em ít để ý.
- Cái thiếu là **cảm giác "đồ của mình"**. Bộ đồ mới ở trên giải quyết việc này: mỗi món mặc vào là thấy bóng dáng khác ngay.
- Cần làm cùng đợt (thuộc phạm vi đồ mặc):
  1. Luật chồng món: **mũ trùm** của áo Tai Cáo luôn hạ sau gáy, nên đội nón/mũ không xung đột. **Kính phi công + nón lá**: quai kính đi dưới vành nón. Giày mua **ẩn giày VRM**.
  2. **Phòng thay đồ** (đã có `dressCam`) xoay nhân vật 360° khi xem thử, để thấy vạt sau áo, ba lô, đuôi khăn.
  3. Người chơi khác qua mạng thấy đúng món mình mặc. Hàm dựng phải chạy từ id món (gửi qua `sendLook`), không phụ thuộc localStorage.
- Không đề xuất thêm tóc, mặt hay thân bán trong cửa hàng ở đợt này, để phạm vi gọn.

## Tổng hợp ngân sách

| nhóm | số món | nguồn | tam giác/món | draw call |
|---|---|---|---|---|
| Áo choàng | 7 | code (thay áo đồng phục) | 620–1.280 | 0 thêm (chung lưới A/T) |
| Mũ / kính / khăn | 3 / 2 / 1 | code | 300–700 | 0 thêm |
| Giày | 3 | code | 420–780 (đôi) | 0 thêm (chung lưới) hoặc 2 nếu tách |
| Ba lô | 3 | code | 380–900 | 2 |
| Chổi | 5 | 4 code + 1 CC0 có sẵn | 640–820 | 2 |
| Thú cưng | 5 (+3 đề xuất) | CC0 có sẵn | giữ | giữ |

Kiểm tra trường hợp nặng nhất (áo Pha Lê + mũ len + kính phi công + khăn + ủng + ba lô vỏ ốc) ≈ 1.280 + 560 + 640 + 700 + 780 + 900 ≈ **4.860 tam giác**, 2–4 draw call thêm cho mỗi nhân vật. Chấp nhận được trên điện thoại khi ≤ 8 người chơi trong tầm nhìn. Người chơi ở xa trên 34 m: tắt SpringBone và viền.
