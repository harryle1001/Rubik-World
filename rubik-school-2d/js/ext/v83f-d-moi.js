// v83f · dữ liệu đặt vật Flow — nhóm Khu mới: playground, market, busstop, culture (dùng v83fKhu để khai khu trước)
// Cách ghi: xem đầu file js/ext/v83f-flow.js và docs/art-v83/DAT-VAT.md. Mỗi khu 1 lệnh v83fDat.

// --- market (Chợ quê) · đất trống phía Đông sát đường (tránh trùng Nông trại Đảo) ---
v83fKhu('market', 'Chợ quê', 3200, -440, 420, 260, {ic:'🧺', desc:'Chợ quê · sạp rau, trái cây, hàng rong', cat:'shop'});
v83fDat('market', [
  ['sap-rau', .13, .48, {s:1.272}], ['bien-go', .33, .48],
  ['den-long', .36, .22, {bong:0}], ['nha-cho', .50, .44, {s:1.618}], ['den-long', .64, .22, {bong:0}],
  ['sap-trai-cay', .84, .44, {s:1.272}],
  ['quay-banh', .08, .66, {s:1.272}],
  ['ro-cam', .35, .64], ['gio-may', .56, .68], ['can', .45, .74],
  ['sap-ca', .18, .86, {s:1.272}], ['thung-xop', .08, .90],
  ['ghe-nhua-xanh', .44, .86], ['ghe-nhua-xanh-thap', .58, .86],
  ['sap-non-la-do-choi', .72, .86, {s:1.272}],
  ['xe-hang-rong', .89, .84, {s:1.272}], ['non-la', .64, .92]
]);

// --- busstop (Trạm xe buýt) · đất trống Tây-Nam sát đường phía Nam ---
v83fKhu('busstop', 'Trạm xe buýt', -880, 2400, 420, 260, {ic:'🚌', desc:'Trạm xe buýt · nhà chờ, tuyến xe quanh đảo', cat:'world'});
v83fDat('busstop', [
  ['choi-ban-ve', .20, .46, {s:1.272}],
  ['nha-cho-xe-buyt', .50, .44, {s:1.618}], ['bien-tram', .68, .44], ['dong-ho-tram', .78, .44],
  ['thung-rac', .36, .64], ['ghe-go', .46, .68], ['ghe-go', .62, .68, {lat:1}],
  ['bien-dung', .74, .66],
  ['cap-da', .38, .72], ['xe-dap', .12, .76],
  ['coc-chan', .16, .88], ['coc-chan', .88, .88],
  ['xe-buyt-ngang', .48, .90, {s:1.618}], ['xe-buyt-cheo', .78, .88, {s:1.272}]
]);

// --- culture (Nhà văn hoá) · đất trống Đông-Bắc sát đường phía Bắc ---
v83fKhu('culture', 'Nhà văn hoá', 1520, -2080, 420, 260, {ic:'🏮', desc:'Nhà văn hoá · sân đình, trống đại, đèn lồng', cat:'world'});
v83fDat('culture', [
  ['den-long-do', .18, .24, {bong:0}], ['den-long-do', .48, .24, {bong:0}],
  ['co-ngu-sac', .08, .44, {bong:0}], ['nha-ngoi', .33, .44, {s:1.618}],
  ['co-ngu-sac', .58, .34, {bong:0}], ['san-khau', .76, .42, {s:1.272}],
  ['trong-dai', .90, .54], ['chau-dao', .18, .50], ['chau-dao', .46, .50],
  ['cot-co', .62, .58, {s:1.272}],
  ['cong-chieng', .84, .68],
  ['ban-tra', .24, .74],
  ['ghe-dau-go', .18, .76, {s:1.272}], ['ghe-dau-go', .30, .76, {s:1.272}],
  ['dau-lan', .64, .88],
  ['chau-dao', .08, .88], ['cong-tam-quan', .48, .94, {s:1.618}], ['chau-dao', .90, .88]
]);

// --- playground (Sân chơi ngoài trời · atlas v85-choi · 24 đồ chơi/thiết bị, né đường phía Đông-Nam) ---
v83fKhu('playground', 'Sân chơi ngoài trời', 560, 1280, 660, 420, {
  ic: '🛝',
  desc: 'Cầu tuột, xích đu, leo núi, bạt nhún và 24 trò vận động ngoài trời',
  cat: 'park'
});
v83fDat('playground', [
  // Cụm 1 — Tây-Bắc: xích đu & cầu tuột
  ['xich-du', .12, .24, {tu:'v85-choi', s:1.272}],
  ['xich-du-lop', .27, .24, {tu:'v85-choi', s:1.272}],
  ['cau-tuot', .14, .52, {tu:'v85-choi', s:1.272}],
  ['cau-tuot-xoan', .28, .54, {tu:'v85-choi', s:1.272}],
  // Cụm 2 — Hàng Bắc: ghế đá nghỉ mát + lối vào Tây có vòi nước uống
  ['ghe-da', .44, .16, {tu:'v85-choi', s:1.272}],
  ['ghe-da', .60, .16, {tu:'v85-choi', s:1.272}],
  ['voi-nuoc-uong', .05, .66, {tu:'v85-choi', s:1.272}],
  // Cụm 3 — Trung tâm φ (0.382 / 0.618): bập bênh, nhà leo, ngựa lò xo, đu quay, bạt nhún
  ['bap-benh', .44, .36, {tu:'v85-choi', s:1.272}],
  ['nha-leo', .58, .38, {tu:'v85-choi', s:1.272}],
  ['ngua-lo-xo', .38, .64, {tu:'v85-choi', s:1.272}],
  ['du-quay', .50, .62, {tu:'v85-choi', s:1.272}],
  ['bat-nhun', .64, .62, {tu:'v85-choi', s:1.272}],
  // Cụm 4 — Đông-Bắc: xà đơn, xà kép, cột leo, thang ngang, vách leo, lưới leo, thang dây
  ['xa-don', .75, .22, {tu:'v85-choi', s:1.272}],
  ['xa-kep', .89, .22, {tu:'v85-choi', s:1.272}],
  ['cot-leo', .69, .44, {tu:'v85-choi', s:1.272}],
  ['thang-ngang', .78, .44, {tu:'v85-choi', s:1.272}],
  ['vach-leo', .92, .44, {tu:'v85-choi', s:1.272}],
  ['luoi-leo', .79, .68, {tu:'v85-choi', s:1.272}],
  ['thang-day', .92, .68, {tu:'v85-choi', s:1.272}],
  // Cụm 5 — Hàng Nam: cây leo, cầu dây, dốc leo núi, đường ống chui, hố cát, bảng vẽ phấn
  ['cay-leo', .12, .90, {tu:'v85-choi', s:1.272}],
  ['cau-day', .30, .88, {tu:'v85-choi', s:1.272}],
  ['doc-leo-nui', .47, .90, {tu:'v85-choi', s:1.272}],
  ['duong-ong-chui', .63, .88, {tu:'v85-choi', s:1.272}],
  ['ho-cat', .79, .92, {tu:'v85-choi', s:1.272}],
  ['bang-ve-phan', .93, .92, {tu:'v85-choi', s:1.272}]
]);
