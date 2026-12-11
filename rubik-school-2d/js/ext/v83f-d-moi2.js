// v83f · dữ liệu đặt vật Flow — 6 khu mở rộng: thu-vien, be-boi, vuon-thu, cho-dem, san-bay-giay, nha-cay (v83fKhu + v83fDat)
// Cách ghi: xem đầu file js/ext/v83f-flow.js và docs/art-v83/DAT-VAT.md. Mỗi khu 1 lệnh v83fKhu + v83fDat.

// --- thu-vien (Thư viện) · đất trống phía Nam sát đường Quảng trường ---
v83fKhu('thu-vien', 'Thư viện', 200, 2640, 420, 260);
v83fDat('thu-vien', [
  ['cay-thu-vien', .06, .34, {s:1.272}], ['ke-sach-cao', .22, .38, {s:1.272}],
  ['ke-sach-doi', .46, .36, {s:1.272}], ['ke-sach-cao', .7, .38, {s:1.272, lat:1}],
  ['cay-thu-vien', .92, .34, {s:1.272, lat:1}],
  ['dem-ngoi-do', .24, .58, {bong:0}], ['dem-ngoi-xanh', .34, .6, {bong:0}],
  ['dem-ngoi-vang', .26, .68, {bong:0}], ['dem-ngoi-la', .36, .7, {bong:0}],
  ['ban-doc-sach', .618, .618, {s:1.272}], ['den-ban', .618, .5, {bong:0}],
  ['chong-sach', .56, .54, {bong:0}], ['sach-mo', .67, .55, {bong:0}],
  ['ghe-go-thu-vien', .77, .64], ['xe-tra-sach', .85, .58],
  ['chau-duong-xi', .1, .86], ['cong-go-thu-vien', .382, .88],
  ['bang-chi-dan', .618, .88], ['chau-cay-tron', .74, .88], ['chau-duong-xi', .9, .86, {lat:1}]
]);

// --- be-boi (Bể bơi) · đất trống Đông-Nam khu thể thao sát đường ---
v83fKhu('be-boi', 'Bể bơi', 2760, 1680, 420, 260);
v83fDat('be-boi', [
  ['chau-dua-canh', .08, .32], ['ghe-nam-du-do', .22, .36],
  ['choi-cuu-ho', .382, .34, {s:1.272}], ['bang-noi-quy', .618, .34],
  ['ghe-nam-du-xanh', .78, .36], ['chau-dua-canh', .92, .32, {lat:1}],
  ['van-nhay', .19, .56], ['be-boi-chinh', .49, .618, {s:2.0, bong:0}],
  ['thang-inox', .75, .54], ['phao-cuu-sinh', .85, .52],
  ['coc-chan-ho-boi', .14, .66], ['coc-chan-ho-boi', .86, .66],
  ['ghe-nhua-ho-boi', .16, .82], ['phao-tron-hong', .3, .82], ['phao-tron-cam', .38, .86],
  ['khan-tam-xep', .64, .8], ['bong-nuoc', .72, .84],
  ['phao-giuong-vang', .84, .76], ['phao-giuong-hong', .86, .88], ['chau-dua-canh', .07, .9]
]);

// --- vuon-thu (Vườn thú) · đất trống Tây-Bắc sát đường ---
v83fKhu('vuon-thu', 'Vườn thú', -520, -1400, 420, 260);
v83fDat('vuon-thu', [
  ['cay-vuon-thu', .08, .34, {s:1.272}], ['chuong-tho-go', .26, .36, {s:1.272}],
  ['cong-vuon-thu', .5, .32, {s:1.272}], ['hang-rao-dai', .76, .34],
  ['cay-vuon-thu', .94, .34, {s:1.272, lat:1}],
  ['dong-rom', .16, .54], ['tho-trang', .26, .58], ['tho-nau', .34, .62], ['tho-dom', .22, .68],
  ['gio-ca-rot', .14, .7], ['mang-an', .32, .76],
  ['huou-sao-dung', .68, .54, {s:1.272}], ['huou-sao-cui', .82, .56],
  ['chim-cong-xoe', .64, .7], ['chim-cong-dung', .78, .72],
  ['mang-nuoc', .9, .68], ['bui-co-hoa', .58, .78, {bong:0}],
  ['hang-rao-dai', .24, .86], ['bien-go-chuong', .39, .86],
  ['hang-rao-ngan', .72, .86], ['xe-cut-kit', .9, .82], ['bui-co-hoa', .1, .88, {bong:0}]
]);

// --- cho-dem (Chợ đêm) · đất trống phía Tây sát đường ---
v83fKhu('cho-dem', 'Chợ đêm', -2080, 160, 420, 260);
v83fDat('cho-dem', [
  ['day-den-long', .5, .24, {s:1.272, bong:0}],
  ['den-long-vang', .08, .3, {bong:0}], ['den-long-do', .92, .3, {bong:0}],
  ['gian-hang-xanh', .18, .44, {s:1.272}], ['gian-hang-do-vang', .44, .44, {s:1.272}],
  ['gian-hang-do-nau', .7, .44, {s:1.272}], ['bien-menu-cho', .88, .44],
  ['tu-kinh-banh', .14, .54], ['thung-rac-xam', .3, .52],
  ['khay-xien-1', .42, .52], ['khay-xien-2', .5, .54],
  ['noi-nuoc-leo', .68, .54], ['thung-da-xanh', .8, .54], ['thung-go-cho', .9, .54],
  ['ban-go-cho', .22, .76], ['ly-tra-sua', .22, .7, {bong:0}],
  ['ghe-nhua-do', .15, .78], ['ghe-dau-go', .29, .78, {s:1.272}],
  ['gian-hang-xanh-la', .84, .82, {s:1.272}], ['ghe-dau-go', .64, .84, {s:1.272}], ['ghe-nhua-do', .72, .84]
]);

// --- san-bay-giay (Sân bay giấy) · đất trống phía Đông sát đường (bỏ ghe-xep-vai vì nền sáng bị xoá) ---
v83fKhu('san-bay-giay', 'Sân bay giấy', 2280, 880, 420, 260);
v83fDat('san-bay-giay', [
  ['cay-san-bay', .08, .38, {s:1.272}], ['be-phong-go', .382, .44, {s:1.272}],
  ['cot-gio-co', .618, .42, {s:1.272}], ['bien-go-san-bay', .76, .44],
  ['cay-san-bay', .93, .38, {s:1.272, lat:1}],
  ['coc-tieu-cam', .24, .58], ['coc-tieu-cam', .52, .58],
  ['may-bay-trang', .36, .62, {bong:0}], ['may-bay-xanh', .48, .66, {bong:0}], ['may-bay-do', .6, .6, {bong:0}],
  ['co-duoi-nheo', .14, .66], ['bien-dich-tron', .86, .64],
  ['ban-gap-giay', .22, .82], ['chong-giay-mau', .18, .74, {bong:0}], ['hop-but-mau', .27, .75, {bong:0}],
  ['tham-picnic-do', .76, .84, {s:1.272, bong:0, nen:1}], ['binh-nuoc-giu-nhiet', .84, .82],
  ['bui-co-cuc', .08, .88, {bong:0}], ['bui-co-cuc', .94, .88, {bong:0}]
]);

// --- nha-cay (Nhà trên cây) · đất trống Bắc-Tây-Bắc sát đường (bỏ cay-lon-phu vì cắt mép) ---
v83fKhu('nha-cay', 'Nhà trên cây', -1000, -2360, 420, 260);
v83fDat('nha-cay', [
  ['den-long-vang', .14, .3, {bong:0}], ['den-long-cam', .88, .28, {bong:0}],
  ['day-leo-1', .1, .44, {bong:0}], ['day-leo-2', .92, .44, {bong:0}],
  ['nha-go-tren-cay', .34, .54, {s:1.272}], ['cau-treo-day', .618, .48, {s:1.272}],
  ['cau-tuot-go', .84, .56, {s:1.272}], ['thang-go-leo', .2, .58], ['thang-day', .48, .56, {bong:0}],
  ['bui-cay-tron', .08, .66], ['gio-keo-day', .52, .68], ['bui-cay-tron', .93, .72],
  ['nam-rung', .18, .78], ['bui-hoa-rung', .28, .86, {bong:0}],
  ['goc-cay-ngoi', .38, .84], ['ong-nhom-go', .64, .76],
  ['bien-go-nha-cay', .76, .84], ['da-cuoi-reu', .62, .88, {bong:0}], ['bui-hoa-rung', .86, .88, {bong:0}]
]);
