// v83f · dữ liệu đặt vật Flow — nhóm Thiên nhiên + nhà + biển: farm, garden, picnic, lotus, lake, dalat, houses
// Cách ghi: xem đầu file js/ext/v83f-flow.js và docs/art-v83/DAT-VAT.md. Mỗi khu 1 lệnh v83fDat.

// 1. NÔNG TRẠI & SỞ THÚ (870×500) — 5 cụm quanh tỉ lệ vàng, chừa lối chính giữa, luống cây & chuồng thú
// (Bỏ qua xeng, cuoc vì còn vệt bóng nhỏ dưới lưỡi)
v83fDat('farm', [
  // Cụm 1: Cối xay nước & giếng góc trên-trái (trên luống rau, cạnh silo)
  ['coi-xay-nuoc', .24, .21],
  ['gieng-nuoc', .17, .23],
  ['dong-rom', .30, .23],
  ['vit', .12, .25],

  // Cụm 2: Chuồng đỏ & góc thu hoạch trên bãi cỏ phải (dưới Nhà nông trại, tránh chồng mái nhà)
  ['chuong-do', .82, .44],
  ['chuong-ga', .93, .43],
  ['dong-rom', .74, .46],
  ['bao-thoc', .91, .49],
  ['thung-sua', .82, .50],
  ['ga-mai-con', .93, .52],
  ['gio-trung', .87, .52],

  // Cụm 3: Máy kéo & luống rau mép trong trái (tỉ lệ vàng dọc ~0.618)
  ['may-keo', .04, .52],
  ['luong-ca-rot', .03, .618, {nen:1}],
  ['luong-bi-do', .03, .70, {nen:1}],
  ['luong-ca-chua', .03, .78, {nen:1}],

  // Cụm 4: Bãi chăn thả & rau xanh mép phải (tỉ lệ vàng dọc ~0.618)
  ['bo-sua', .76, .58],
  ['bo-sua', .88, .60, {lat:1}],
  ['lon', .82, .618],
  ['hang-rao', .87, .67],
  ['luong-bap-cai', .87, .74, {nen:1}],

  // Cụm 5: Tiền sảnh hai bên cổng (ngoài rào chuồng chim cánh cụt & đà điểu, chừa lối đi giữa u=0.47..0.53)
  ['hang-rao', .04, .98],
  ['dong-rom', .95, .92],
  ['bao-thoc', .61, 1.03],
  ['thung-sua', .39, 1.03]
]);

// 2. VƯỜN HOA ĐÀ LẠT (450×250) — chừa toàn bộ 12 ô hoa (3 hàng × 4 cột ở u=0.02..0.98, v=0.08..0.98) & biển tên giữa trên
// (Bỏ qua cong-tre, bao-dat bị hở sáng khi tách nền)
v83fDat('garden', [
  // Cụm trên: sát viền trên & góc trên-trái/trên-phải ngoài 12 ô hoa (né đường đạp xe y=70)
  ['chau-nau', .03, .04],
  ['xe-cut-kit', .24, .04],
  ['chau-hoa-treo', .18, .03, {bong:0}],
  ['chau-cam', .76, .04],
  ['chau-hoa-treo', .82, .03, {bong:0}],
  ['den-vuon', 1.02, .12],

  // Hai bên rìa ngoài vườn: Nhà kính (bên phải thoáng), Giàn tử đằng, thông ôm viền
  ['cay-thong', -.04, .382],
  ['cay-thong', 1.04, .32],
  ['nha-kinh', 1.15, .42],
  ['gian-tu-dang', 1.15, .74],
  ['bui-cay', 1.04, .69],

  // Sân dạo dưới vườn (v=1.08..1.30): chừa trọn hàng 3 (Dã quỳ, Hoa lan, Mimosa, Cát tường)
  ['xe-hoa', .12, 1.24],
  ['chau-xam', .03, 1.20],
  ['binh-tuoi', .21, 1.26],
  ['ghe-go', .31, 1.16],

  // Tâm điểm sân trước vườn: Đồng hồ hoa & lối đá lát
  ['dong-ho-hoa', .50, 1.12, {nen:1}],
  ['bien-trong', .40, 1.25],
  ['bo-hoa', .60, 1.25],
  ['da-lat', .50, 1.32, {nen:1}],

  // Cụm dưới-phải: Luống hoa mẫu & góc ươm cây ngoài hàng rào
  ['luong-hoa', .86, 1.20, {nen:1}],
  ['ghe-go-2', .70, 1.16],
  ['thung-trong-cay', .96, 1.26]
]);

// 3. KHU PICNIC (270×170) — tỉ lệ 0.618 vừa sân nhỏ, tránh 6 thảm gốc & NPC Chú Bình (u=0.56, v=0.90)
v83fDat('picnic', [
  // Cụm 1: Võng & diều góc trên-trái (bãi cỏ trên hàng thảm 1)
  ['vong-hai-cay', .19, .10, {s:1}],
  ['gio-may', .14, .34, {s:.618}],
  ['dua-hau', .23, .35, {s:.618}],
  ['dieu', .58, .06, {s:.618, bong:0}],

  // Cụm 2: Lều & âm nhạc trên-phải
  ['leu-tam-giac', .88, .07, {s:.618}],
  ['banh-mi', .42, .34, {s:.618}],
  ['binh-nuoc-cam', .49, .36, {s:.618}],
  ['dan-ghita', .79, .35, {s:.618}],

  // Cụm 3: Góc nướng BBQ & bàn gỗ mép phải
  ['ban-picnic', .96, .52, {s:.618}],
  ['bep-bbq', .98, .67, {s:.618}],
  ['thung-da', .96, .79, {s:.618}],
  ['ghe-xep', .88, .79, {s:.618}],

  // Cụm 4: Ô che & đồ ăn góc dưới-trái + dưới-phải (tránh Chú Bình)
  ['o-che', .06, .83, {s:.618}],
  ['banh-sandwich', .18, .85, {s:.618}],
  ['bong', .32, .93, {s:.618}],
  ['khan-gap', .77, .94, {s:.618, nen:1}]
]);

// 4. ĐẦM SEN (360×250) — hồ sen ở giữa, chừa cầu gỗ dưới (u=0.45..0.55, v=0.76..1) & biển Đầm sen
// (Bỏ qua ca-chep, non-la bị ăn chi tiết khi tách nền)
v83fDat('lotus', [
  // Cụm 1: Chòi lục giác góc bờ trên-phải nhìn ra đầm
  ['choi-luc-giac', .89, .16, {s:.618}],
  ['ghe-dau', .80, .18, {s:.618}],

  // Cụm 2: Khóm sen lớn bên trái (tỉ lệ vàng ~0.382)
  ['cum-sen-lon', .33, .382, {s:.618, nen:1}],
  ['bup-sen', .24, .46, {s:.618}],
  ['cum-la-noi', .22, .29, {s:.618, nen:1}],
  ['la-sen-to', .25, .60, {s:.618, lat:1, nen:1}],

  // Cụm 3: Khóm sen lớn & thuyền thúng bên phải (tỉ lệ vàng ~0.618)
  ['cum-sen-lon', .67, .52, {s:.618, lat:1, nen:1}],
  ['la-sen-to', .57, .31, {s:.618, nen:1}],
  ['hoa-sen', .618, .36, {s:.618, nen:1}],
  ['bup-sen', .74, .40, {s:.618}],
  ['la-sen-nho', .48, .23, {s:.618, nen:1}],
  ['hoa-sen', .39, .48, {s:.618, nen:1}],

  // Cụm 4: Thuyền thúng & sinh vật mặt hồ + bờ dưới
  ['thuyen-thung', .43, .618, {s:.618}],
  ['mai-cheo', .49, .63, {s:.618, nen:1}],
  ['cum-la-noi', .73, .66, {s:.618, nen:1}],
  ['ca-vang', .59, .69, {s:.618, nen:1}],
  ['bo-sen', .21, .79, {s:.618, nen:1}],
  ['co-dung', .82, .70, {s:.618}],
  ['co-bay', .38, .22, {s:.618, bong:0}],
  ['chuon-chuon', .64, .44, {s:.618, bong:0}]
]);

// 5. HỒ CÁ KOI & CẮM TRẠI (820×470) — 5 cụm quanh hồ, giữ trống cầu gỗ ngang (v=0.45..0.55) & biển góc trên-trái
v83fDat('lake', [
  // Cụm 1: Nhà gỗ kiểm lâm góc trên-trái (dưới biển tên r.y+34)
  ['nha-go', .09, .26],
  ['bo-cui', .17, .28],
  ['bia-da', .04, .31],

  // Cụm 2: Bãi trại xanh & cầu tàu bờ đông-bắc
  ['leu-xanh', .77, .17],
  ['lua-trai', .84, .23],
  ['noi-treo', .88, .20],
  ['ghe-xep', .72, .25],
  ['tui-ngu', .79, .11, {nen:1}],
  ['cau-tau', .75, .37],
  ['ca-no', .65, .36],

  // Cụm 3: Bãi trại đỏ & xuồng kayak góc dưới-trái
  ['leu-do', .10, .82],
  ['den-bao', .05, .84],
  ['ba-lo', .16, .85],
  ['xuong-kayak', .23, .73],
  ['can-cau', .19, .67],

  // Cụm 4: Bãi trại vàng góc dưới-phải
  ['leu-vang', .84, .82],
  ['lua-trai', .75, .85, {s:.618}],
  ['keo-deo-nuong', .70, .87],
  ['khuc-go', .79, .89],

  // Cụm 5: Đàn cá Koi trên mặt nước xanh (tránh cầu ngang giữa hồ)
  ['ca-koi-do', .382, .31, {nen:1}],
  ['ca-koi-vang', .54, .28, {lat:1, nen:1}],
  ['ca-koi-den', .29, .63, {nen:1}],
  ['ca-koi-trang', .39, .72, {lat:1, nen:1}]
]);

// 6. PHỐ NHÀ ĐÀ LẠT (1200×96) — 5 cụm dọc vỉa hè & khe nhà, chừa cửa nhà + cổng đá (u≈0.13, u≈0.65)
v83fDat('dalat', [
  // Cụm 1: Đầu phố & khe trái (cạnh cổng trái)
  ['hop-thu', .09, .54],
  ['chau-hoa', .02, .57],
  ['bui-hoa', .268, .55],

  // Cụm 2: Góc cà phê ngoài trời cạnh quán Cà phê (u=0.15..0.25)
  ['bang-den', .16, .58],
  ['ban-tron', .23, .59],
  ['ghe-quan', .21, .59],
  ['ghe-quan', .25, .59, {lat:1}],
  ['bien-treo', .268, .28, {bong:0}],

  // Cụm 3: Góc tiệm hoa quanh tỉ lệ vàng 0.382
  ['ban-tron', .355, .58],
  ['ghe-quan', .338, .58],
  ['thung-hoa', .388, .56],
  ['chau-hoa', .405, .58],
  ['bui-hoa', .468, .58],
  ['bon-hoa-da', .492, .55, {nen:1}],

  // Cụm 4: Điểm nhấn sân ga / xe đạp cạnh lối vào 3420 (tránh lòng đường u=0.64..0.67)
  ['cay-thong', .605, .51],
  ['xe-dap', .622, .59],
  ['chau-hoa', .59, .58],
  ['bang-den', .688, .58],

  // Cụm 5: Cụm tiệm bánh & cuối phố (0.78..0.93)
  ['bac-da', .79, .59, {nen:1}],
  ['thung-hoa', .805, .55],
  ['den-pho', .815, .56],
  ['hop-thu', .915, .55],
  ['bon-hoa-da', .918, .56, {nen:1}]
]);

// 7. KHU NHÀ HỌC SINH (374×562) — trang trí hiên trước nhà giữa các cửa & hai khoảng sân trống hàng 3
v83fDat('houses', [
  // Hàng 0 (v≈0.17): ven hiên cạnh khe nhà, tránh cửa u=0.20, 0.49, 0.68, 0.90
  ['hom-thu', .415, .17],
  ['luong-hoa', .565, .17],
  ['den-hien', .785, .12, {bong:0}],
  ['tham-chui-chan', .676, .18, {nen:1}],

  // Hàng 1 (v≈0.44): góc sân bên Nhà Nhật & Lâu đài mini
  ['den-hien', .567, .35, {bong:0}],
  ['hom-thu', .795, .44],
  ['hang-rao', .14, .44],

  // Hàng 2 (v≈0.67): chậu hoa & vòi nước khe giữa 4 nhà
  ['voi-nuoc', .235, .67],
  ['chong-thung', .46, .67],
  ['luong-hoa', .735, .67],
  ['tham-chui-chan', .348, .69, {nen:1}],

  // Hàng 3 (v=0.77..0.99): khoảng sân trống trên Nhà Khải Bình & góc phải cạnh Villa
  ['sao-phoi-do', .17, .79],
  ['chuong-cho', .21, .86],
  ['cay-xanh', .05, .85, {s:1.272}],
  ['binh-tuoi', .10, .86],
  ['cay-xanh', .92, .82, {s:1.272}],
  ['luong-hoa', .84, .84, {nen:1}],
  ['den-hien', .795, .89, {bong:0}],
  ['da-lat', .12, .99, {nen:1}]
]);
