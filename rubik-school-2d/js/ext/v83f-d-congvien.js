// v83f-d-congvien.js — Nhóm công viên: giantchess, rubikpark, pond, flowerfield, art
// Quy ước tỉ lệ vàng φ (s chỉ dùng 0.618, 1, 1.272, 1.618), chừa lối đi & vật chơi chính, nằm gọn trong khung cắt của khu.
'use strict';
(function () {
  if (typeof v83fDat !== 'function') return;

  // 1. Quảng trường cờ vua khổng lồ (560x500)
  // Bàn cờ 8x8 chiếm u 0.24..0.95, v 0.02..0.94; Ông Tư ở (u 0.50, v 0.96), biển tên u 0.40..0.60, v 0.98
  v83fDat('giantchess', [
    // Tượng cây hình quân cờ & ghế dọc dải sân trái (ngoài hẳn bàn cờ lớn)
    ['vua-cay-xanh', .05, .16, { s: 1.272 }],
    ['hau-cay-xanh', .15, .20],
    ['ghe-trong-tai', .17, .34],
    ['tuong-cay-xanh', .05, .36],
    ['ma-cay-xanh', .05, .48],
    ['o-ban-co', .13, .48, { nen: 1, bong: 0 }],
    ['ghe-bang', .06, .58, { s: 1.272 }],
    ['xe-cay-xanh', .05, .70],
    ['tot-cay-xanh', .16, .78],
    ['tot-cay-xanh', .05, .88],
    // Đủ 6 quân trắng + 6 quân đen, ghế băng, biển gỗ dọc viền nam & mép phải (tránh Ông Tư & biển tên)
    ['ghe-bang', .08, .97, { s: 1.272 }],
    ['vua-trang', .16, .97],
    ['hau-trang', .21, .97],
    ['xe-trang', .26, .97],
    ['tuong-trang', .31, .97],
    ['ma-trang', .35, .97],
    ['tot-trang', .39, .97],
    ['bien-go', .63, .97],
    ['tot-den', .68, .97],
    ['ma-den', .73, .97],
    ['tuong-den', .78, .97],
    ['xe-den', .83, .97],
    ['hau-den', .88, .97],
    ['vua-den', .93, .97],
    ['ghe-bang', .97, .16, { s: 1.272, lat: 1 }],
    ['xe-trang', .97, .32, { lat: 1 }],
    ['ma-trang', .97, .50, { lat: 1 }],
    ['xe-cay-xanh', .97, .68],
    ['tot-cay-xanh', .97, .86],
  ]);

  // 2. Tượng đài Rubik (360x500)
  // Tượng đài đặt tại tâm quảng trường (0.50, 0.46), Bạn Minh ở (0.50, 0.74), biển tên u 0.35..0.65, v 0.95
  v83fDat('rubikpark', [
    ['dai-phun-nuoc', .16, .82],
    ['rubik-khong-lo-tren-be', .50, .46, { s: 1.272 }],
    ['cong-hoa', .92, .42, { s: 1.272 }],
    ['tuong-dong', .08, .56],
    ['bia-da', .86, .66],
    ['bia-da_2', .12, .68],
    ['bon-hoa-tron', .17, .97],
    ['bon-hoa-tron', .83, .97],
    ['bon-hoa-tron', .34, .82, { s: .618 }],
    ['bon-hoa-tron', .66, .82, { s: .618 }],
    ['ghe-bang', .09, .76, { s: 1.272 }],
    ['ghe-bang', .91, .76, { s: 1.272, lat: 1 }],
    ['cot-den', .06, .64],
    ['cot-den', .94, .64],
    ['voi-uong-nuoc', .93, .82],
    ['thung-rac', .93, .92],
    ['bo-cau', .23, .90, { s: .618 }],
    ['bo-cau', .28, .87, { s: .618, lat: 1 }],
    ['bo-cau', .25, .92, { s: .618 }],
  ]);

  // 3. Hồ câu thư giãn (560x500)
  // Mặt hồ u 0.16..0.84, v 0.05..0.70; cầu Bác Ba ở u 0.50, v 0.65..0.78; biển tên u 0.14..0.32, v 0.92
  v83fDat('pond', [
    ['nha-san-cau-ca', .90, .54, { s: 1.272, lat: 1 }],
    ['cau-go-cong', .50, .48, { s: 1 }],
    ['cay-lieu', .08, .44, { s: 1.272 }],
    ['cay-lieu', .93, .26, { s: 1.272 }],
    ['cum-da', .12, .68],
    ['cum-da', .90, .74, { lat: 1 }],
    ['bui-co-nen', .18, .66],
    ['bui-co-nen', .83, .64],
    ['ghe-xep', .32, .78],
    ['ghe-xep', .68, .78, { lat: 1 }],
    ['can-cau', .43, .76],
    ['xo', .56, .77],
    ['hop-moi', .59, .79],
    ['xo', .74, .78],
    ['den-bao', .84, .60],
    ['thuyen-cheo', .34, .34, { nen: 1, bong: 0 }],
    ['la-sen', .24, .54, { nen: 1, bong: 0 }],
    ['la-sen-2', .74, .52, { nen: 1, bong: 0 }],
    ['vit', .64, .34, { nen: 1, bong: 0 }],
    ['ech', .76, .54, { nen: 1, bong: 0 }],
    ['ca-koi', .34, .60, { nen: 1, bong: 0 }],
    ['phao-cau', .47, .58, { nen: 1, bong: 0 }],
    ['cot-den', .83, .89, { tu: 'rubikpark' }],
    ['bon-hoa-tron', .63, .96, { tu: 'rubikpark', s: .618 }],
    ['thung-rac', .94, .92, { tu: 'rubikpark' }],
  ]);

  // 4. Cánh đồng hoa (1056x590)
  // Lối đi dọc ở u 0.48..0.52, Bác Ru ở (0.44, 0.94), biển tên u 0.38..0.47, v 0.92 & u 0.55, v 0.98
  v83fDat('flowerfield', [
    // Công trình điểm nhấn dọc viền nam (chừa trống biển "Cánh đồng hoa" vùng u 0.29..0.48)
    ['coi-xay-gio', .70, .98, { s: 1.272 }],
    ['choi-nghi-go', .23, .98, { s: 1.272 }],
    ['xich-du-hoa', .59, .98],
    ['cong-hoa-hong', .15, .98, { s: 1.272 }],
    ['cong-hoa-hong', .79, .98, { s: 1.272, lat: 1 }],
    ['xe-dap-gio-hoa', .53, .97],
    ['hang-rao-trang', .07, .98],
    ['hang-rao-trang', .89, .98, { lat: 1 }],
    ['bu-nhin', .14, .80],
    ['luong-huong-duong', .23, .80],
    ['luong-huong-duong', .78, .80],
    ['cam-tu-cau-xanh', .33, .98],
    ['cam-tu-cau-tim', .64, .98],
    ['bui-hoa-hong', .74, .98],
    ['bui-hoa-hong-hong', .34, .86],
    ['bui-hoa-hong-trang', .66, .86],
    ['bui-hoa-hong-2', .84, .86],
    ['luong-oai-huong', .26, .66],
    ['luong-oai-huong', .74, .66],
    ['tulip-do', .45, .72],
    ['tulip-do-2', .55, .72],
    ['tulip-vang-cam', .45, .84],
    ['tulip-vang-cam', .55, .88],
    ['bui-hoa-cuc-trang', .28, .98],
    ['bui-hoa-cuc-trang', .86, .96, { lat: 1 }],
    ['binh-tuoi-xanh', .48, .98],
    ['buom', .36, .66, { bong: 0 }],
    ['buom', .64, .68, { bong: 0, lat: 1 }],
    ['ong', .55, .78, { bong: 0 }],
    ['ong-2', .44, .76, { bong: 0 }],
  ]);

  // 5. Góc họa sĩ (270x360)
  // Lối đi uốn giữa u 0.45..0.58, biển tên (0.48, 0.85), Họa sĩ Nam ở (0.52, 0.92)
  v83fDat('art', [
    ['tuong-tranh', .16, .18],
    ['tuong-ban-than', .31, .16],
    ['khung-tranh', .41, .14],
    ['khung-tranh', .68, .16],
    ['gia-ve-tranh', .88, .24],
    ['du-che', .12, .46],
    ['du-che', .91, .53, { lat: 1 }],
    ['cuon-giay', .34, .24],
    ['bang-mau', .18, .60],
    ['hop-co-but', .80, .60],
    ['tuyp-mau', .88, .64],
    ['ghe-dau', .14, .68],
    ['ban-ve', .87, .79],
    ['xo', .18, .85],
    ['xo', .78, .87, { lat: 1 }],
    ['but-chi-lon', .08, .97, { s: 1.272 }],
    ['but-chi-lon', .92, .97, { s: 1.272, lat: 1 }],
  ]);
})();
