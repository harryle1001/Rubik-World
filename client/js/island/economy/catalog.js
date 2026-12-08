// economy/catalog.js — DANH MỤC HÀNG HOÁ dùng chung client + server (server/economy.js đọc file này để kiểm giá — chỉ dữ liệu, không import).
// Tiền tệ: 🪙 ĐỒNG VÀNG (kiếm khi chơi) · 💎 KIM CƯƠNG HỒNG (chỉ có khi bố mẹ nạp qua cổng phụ huynh hoặc chủ game tặng).
// Giá theo tỷ lệ vàng φ ≈ 1,618 và dãy Fibonacci; chơi đủ là mua được đa số đồ bằng đồng vàng — món 💎 chỉ là đồ trang trí đặc biệt, không mạnh hơn.
// Không có hộp quà may rủi: mọi món đều thấy rõ giá và biết chắc mình nhận được gì.
// tab: wear (đồ mặc) · ride (phương tiện) · pet (thú cưng) · loot (vật phẩm nhặt được: sell = giá bán lại) · use (vật phẩm dùng được: pack = số cái/gói)
export const PHI = (1 + Math.sqrt(5)) / 2;   // ≈ 1.6180339887
export const FIB = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610, 987, 1597, 2584];
export function nearestFib(n) {
  const v = Math.max(1, Number(n) || 1);
  let best = FIB[0], bd = Math.abs(v - best);
  for (let i = 1; i < FIB.length; i++) {
    const d = Math.abs(v - FIB[i]);
    if (d <= bd) { bd = d; best = FIB[i]; }
  }
  return best;
}
export function phiPrice(base, tier = 0) {
  return nearestFib(Math.round(base * (PHI ** Math.max(0, tier | 0))));
}

export const START_GOLD = 34;           // tài khoản mới
export const FREE = ['bike-0'];          // tặng sẵn: Xe đạp đi học
export const CAP0 = 21;                  // sức chứa cặp ban đầu (ô), nâng bằng đồng vàng theo φ
export const CAP_STEPS = [34, 55, 89, 144];
export const CAP_UP = CAP_STEPS.map((cap, tier) => ({ cap, gold: phiPrice(55, tier) }));   // 55 · 89 · 144 · 233
const W = (id, slot, icon, name, gold, desc, x = {}) => ({ id, tab: 'wear', slot, icon, name, price: { gold }, desc, ...x });
const R = (id, kind, icon, name, price, desc, x = {}) => ({ id, tab: 'ride', kind, icon, name, price, desc, ...x });
const L = (id, icon, name, sell, desc, kind = 'nl') => ({ id, tab: 'loot', icon, name, sell, desc, kind });
const U = (id, icon, name, gold, pack, desc) => ({ id, tab: 'use', icon, name, price: { gold }, pack, desc });
export const BIKE_NAMES = ['Xe đạp đi học', 'Xích lô', 'Xe omafiets', 'Xe chở hàng bakfiets', 'Xe mamachari', 'Xe khung đen cổ điển', 'Xe đua đường trường', 'Xe leo núi', 'Xe BMX', 'Xe đạp đôi tandem',
  'Xe penny-farthing', 'Xe kéo rickshaw', 'Xe đạp nằm', 'Xe fat bike', 'Xe đạp gấp', 'Xe cruiser bãi biển', 'Xe fixie', 'Xe đạp tre', 'Xe velomobile', 'Xe đạp một bánh'];
const BIKE_GOLD = [0, 34, 21, 34, 21, 21, 55, 34, 34, 55, 55, 34, 55, 34, 21, 21, 34, 34, 89, 55];
export const ITEMS = [
  // ---------- (a) ĐỒ MẶC ----------
  W('cape-do', 'cape', '🧥', 'Áo choàng Múa Lân', 21, 'Ngắn ngang hông, gấu 5 múi như vảy lân, vai có lông xù, nơ đồng.', { col: '#9b2335' }),
  W('cape-lam', 'cape', '🌌', 'Áo choàng Thiên Văn', 21, 'Dài tới mắt cá, cổ đứng cao, 13 ngôi sao xếp theo xoắn ốc vàng φ.', { col: '#24346b' }),
  W('cape-luc', 'cape', '🌿', 'Áo tơi lá', 21, 'Áo mưa lá của nhà nông Việt: 3 tầng lá chồng, mép tua răng cưa — nước trượt khỏi lá như trên mái nhà.', { col: '#2f6b45' }),
  W('cape-tim', 'cape', '🦊', 'Áo choàng Mũ Tai Cáo', 21, 'Mũ trùm sau gáy có 2 tai cáo, 3 khuy sừng trước ngực.', { col: '#5b3a8e' }),
  W('cape-vang', 'cape', '🧶', 'Poncho Thổ Cẩm', 21, 'Tấm vải chui đầu, 5 dải hoa văn theo tỉ lệ 3:1:2:1:3 và 21 tua rua — 21 là số Fibonacci!', { col: '#c9962a' }),
  W('cape-den', 'cape', '🦇', 'Áo choàng Cánh Đêm', 21, 'Vạt xoè rộng như đôi cánh, gấu răng cưa, lót 8 chấm sáng như sao đêm.', { col: '#26232b' }),
  W('cape-hong', 'cape', '💠', 'Áo choàng Pha Lê Bình Minh', 0, 'Đồ đặc biệt: 3 lớp vạt như cánh hoa, đuôi áo chạm đất, cầu vai và 8 hạt pha lê hồng.', { col: '#d0508a', price: { gem: 34 } }),
  W('hat-tim', 'hat', '🎩', 'Mũ chóp Sao Chổi', 13, 'Chóp mũ gập 2 khúc theo góc φ, vành lượn 8 sóng, sao vàng đính trên dải mũ.', { col: '#6b4aa8' }),
  W('hat-lam', 'hat', '👒', 'Nón lá', 13, 'Nón lá Việt Nam: bán kính vành gấp φ lần chiều cao, 8 vòng nan, quai lụa xanh.', { col: '#2a3f7a' }),
  W('hat-do', 'hat', '🧢', 'Mũ len Quả Bông Rubik', 13, 'Mũ len ôm đầu, gấu lật đủ 6 màu khối Rubik, quả bông to trên đỉnh.', { col: '#8e2433' }),
  W('glass-round', 'glasses', '👓', 'Kính tròn Nhà Thiên Văn', 21, 'Gọng tròn mảnh, mắt kính trong, dây đeo cổ như nhà thiên văn xưa.', { v: 'round' }),
  W('glass-square', 'glasses', '🥽', 'Kính phi công Cánh Diều', 21, 'Kính bảo hộ phi công: 2 cốc kính dày, quai da ôm đầu — hợp lái máy bay và chổi bay.', { v: 'square' }),
  W('scarf-fibo', 'scarf', '🧣', 'Khăn sọc Fibonacci', 34, 'Sọc rộng theo tỉ lệ 5:1:2:1:3 — không phải sọc đều đâu!'),
  W('scarf-ran', 'scarf', '🧣', 'Khăn rằn Nam Bộ', 21, 'Khăn caro đen trắng của người miền Tây: gấp tam giác, buộc nút trước cổ.'),
  W('shoe-do', 'shoes', '👟', 'Giày chạy Cánh Gió', 13, 'Đế dày, 3 dải dán, gót có cánh nhỏ 3 lông (chỉ để đẹp thôi nhé).', { col: '#d23a3a' }),
  W('shoe-lam', 'shoes', '🩴', 'Guốc mộc quai xanh', 13, 'Guốc gỗ Việt Nam đế khối, quai bản to màu xanh, đi kèm tất trắng.', { col: '#2f7fd0' }),
  W('shoe-vang', 'shoes', '🥾', 'Ủng vịt đi mưa', 21, 'Ủng vàng cao cổ, mũi ủng có mắt và mỏ vịt — lội nước thoải mái.', { col: '#f2c14e' }),
  W('bag-cam', 'pack', '💼', 'Cặp táp học trò', 21, 'Cặp da nằm ngang, nắp gập phủ 1/φ mặt trước, khoá cài đồng.', { col: '#f08a24' }),
  W('bag-xanh', 'pack', '🧺', 'Gùi mây Tây Nguyên', 21, 'Gùi đan miệng loe rộng gấp φ đáy, 8 vòng đan, lá rừng thò ra miệng gùi.', { col: '#3fa36b' }),
  W('bag-pha-le', 'pack', '🐚', 'Ba lô Vỏ Ốc Xà Cừ', 0, 'Đồ đặc biệt: vỏ ốc xoắn 4 vòng nhỏ dần theo 1/φ, viền ngọc trai — sức chứa như ba lô thường.', { col: '#ff7ab8', price: { gem: 21 } }),
  // đợt 2 (docs/giam-doc/thiet-ke-cua-hang-dot-2.md)
  W('cape-ao-dai', 'cape', '👘', 'Áo dài xanh lam', 34, 'Áo dài có tà trước và tà sau, xẻ hai bên từ eo để bước đi thoải mái.', { col: '#3a6fcc' }),
  W('cape-chim-lac', 'cape', '🪶', 'Áo choàng Lông Chim Lạc', 0, 'Đồ đặc biệt: Chim Lạc khắc trên trống đồng Đông Sơn hơn 2.000 năm tuổi. Áo có 34 lông vũ — 34 là số Fibonacci.', { col: '#d4a24a', price: { gem: 34 } }),
  W('hat-khan-dong', 'hat', '🎎', 'Khăn đóng', 13, 'Khăn đóng đội cùng áo dài ngày Tết; nếp bắt chéo trên trán gọi là "chữ nhân".', { col: '#3d2b3f' }),
  W('hat-quai-thao', 'hat', '👒', 'Nón quai thao', 21, 'Nón của liền chị Quan họ Bắc Ninh — dân ca Quan họ là di sản văn hoá thế giới từ năm 2009.', { col: '#a8744a' }),
  W('hat-mo-qua', 'hat', '🧕', 'Khăn mỏ quạ', 13, 'Khăn vuông gấp chéo, chóp nhọn giữa trán như mỏ quạ — khăn của các bà, các chị vùng Kinh Bắc.', { col: '#3d2b3f' }),
  W('glass-lan', 'glasses', '🤿', 'Kính lặn ống thở', 21, 'Mặt kính giữ một lớp không khí trước mắt nên dưới nước em vẫn nhìn rõ.', { v: 'glass-lan' }),
  W('glass-sao', 'glasses', '⭐', 'Kính Ngôi Sao', 21, 'Trong ngôi sao 5 cánh, các cạnh cắt nhau chia đoạn đúng theo tỉ lệ vàng φ ≈ 1,618.', { v: 'glass-sao' }),
  W('scarf-lei', 'scarf', '🌺', 'Vòng hoa Hawaii', 13, 'Người Hawaii tặng vòng hoa lei khi đón khách. 21 bông xếp theo 8 · 5 · 5 · 3.'),
  W('scarf-co-xep', 'scarf', '🪭', 'Cổ áo xếp ly', 21, 'Gấp nếp làm tấm vải mỏng cứng lên — bìa các-tông cũng cứng nhờ nếp gấp.'),
  W('shoe-to-ong', 'shoes', '🩴', 'Dép tổ ong', 13, 'Lỗ lục giác xếp kín mặt phẳng mà tốn ít vật liệu nhất — ong mật đã "tính" ra điều này từ lâu.', { col: '#6fae94' }),
  W('shoe-bata', 'shoes', '👟', 'Giày vải bata', 13, 'Đế cao su có rãnh làm tăng ma sát nên chạy trên sân trường không bị trơn.', { col: '#efe3c8' }),
  W('bag-rubik', 'pack', '🧊', 'Ba lô Khối Rubik', 34, 'Khối Rubik 3×3 có hơn 43 tỉ tỉ cách xếp, cách nào cũng giải được trong tối đa 20 bước.', { col: '#d8433a' }),
  W('bag-phi-hanh', 'pack', '🚀', 'Bình dưỡng khí Phi Hành Gia', 0, 'Đồ đặc biệt: Mặt Trăng không có không khí nên phi hành gia mang bình dưỡng khí. Sức chứa như ba lô thường.', { col: '#f7efdc', price: { gem: 21 } }),
  // đợt 3: phụ kiện (acc) & đồ cầm tay (hand) (docs/giam-doc/thiet-ke-cua-hang-dot-3.md)
  W('acc-kep-buom', 'acc', '🦋', 'Kẹp tóc Bướm', 13, 'Hai cánh bướm giống hệt nhau như soi gương: đó là đối xứng trục. Gấp đôi tờ giấy, cắt một nửa hình, mở ra là được con bướm.'),
  W('acc-no-lua', 'acc', '🎀', 'Nơ lụa Vạn Phúc', 13, 'Một sợi tơ rút ra từ kén tằm dài gần 1 km. Làng lụa Vạn Phúc (Hà Đông) dệt lụa tơ tằm đã hơn 1.000 năm.', { hatOff: true }),
  W('acc-hoa-sen', 'acc', '🪷', 'Hoa sen cài tóc', 21, 'Mặt lá sen có vô số gai siêu nhỏ, nên giọt nước lăn tròn mà không thấm. Người ta gọi đó là "hiệu ứng lá sen".'),
  W('acc-tai-meo', 'acc', '🐱', 'Băng đô Tai Mèo', 21, 'Mỗi tai mèo có khoảng 32 cơ, nên mèo xoay tai gần nửa vòng để nghe tiếng động mà không cần quay đầu.', { hatOff: true }),
  W('acc-hoa-tai', 'acc', '💧', 'Hoa tai Giọt Nước', 13, 'Giọt mưa đang rơi thực ra gần tròn. Hình giọt nước nhọn đầu chỉ là cách vẽ cho dễ nhận ra.'),
  W('acc-vong-cuom', 'acc', '📿', 'Vòng tay Cầu Vồng', 8, '21 hạt cườm xếp đúng thứ tự 7 màu cầu vồng: đỏ, cam, vàng, lục, lam, chàm, tím. Vòng lặp lại 3 lần.'),
  W('acc-dong-ho', 'acc', '⌚', 'Đồng hồ đeo tay', 21, 'Mỗi ngày kim phút quay 24 vòng, còn kim giờ chỉ quay 2 vòng.'),
  W('acc-tram-phuong', 'acc', '🐦', 'Trâm cài Phượng Hoàng', 0, 'Đồ đặc biệt. Long, Lân, Quy, Phụng là "tứ linh", bốn con vật linh thiêng hay được chạm trên mái đình, mái chùa Việt Nam.', { price: { gem: 13 }, hatOff: true }),
  W('hand-o-giay', 'hand', '☂️', 'Ô giấy dầu', 21, 'Giấy được quét dầu nên nước mưa không thấm qua: dầu và nước không hoà tan vào nhau.'),
  W('hand-quat-nan', 'hand', '🪭', 'Quạt nan', 13, 'Quạt làm mồ hôi bay hơi nhanh hơn. Mồ hôi bay hơi mang theo hơi nóng của da, nên em thấy mát.'),
  W('hand-den-ong-sao', 'hand', '🌟', 'Đèn ông sao', 21, 'Đêm rằm tháng Tám, Mặt Trăng nằm phía đối diện Mặt Trời nên cả mặt trăng được chiếu sáng: trăng tròn.'),
  W('hand-chong-chong', 'hand', '🌀', 'Chong chóng giấy', 8, 'Gió đẩy vào cánh nghiêng làm chong chóng quay. Tua-bin gió phát điện cũng quay theo cách này. Em chạy càng nhanh, chong chóng quay càng nhanh.'),
  W('hand-dieu-giay', 'hand', '🪁', 'Diều giấy', 13, 'Gió thổi vào mặt diều nghiêng tạo lực nâng diều lên. Đuôi diều giữ cho diều không lộn vòng.'),
  W('hand-can-cau', 'hand', '🎣', 'Cần câu tre', 13, 'Phao nổi vì nó nhẹ hơn lượng nước mà nó chiếm chỗ. Đó là định luật Ác-si-mét.'),
  W('hand-kinh-lup', 'hand', '🔍', 'Kính lúp', 13, 'Thấu kính lồi bẻ cong ánh sáng nên vật nhìn to hơn. Đừng bao giờ soi Mặt Trời qua kính lúp: nắng hội tụ có thể gây cháy và làm hỏng mắt.'),
  W('hand-den-keo-quan', 'hand', '🏮', 'Đèn kéo quân', 0, 'Đồ đặc biệt. Hơi nóng bay lên làm tán giấy trên đỉnh quay, kéo theo vòng hình cá chép chạy quanh đèn. Đây là đèn Trung Thu cổ của Việt Nam.', { price: { gem: 21 } }),
  // đợt 3: 8 đồ mặc mới cho các ô cũ
  W('hat-noi', 'hat', '🎨', 'Mũ nồi Hoạ Sĩ', 13, 'Từ 3 màu cơ bản pha ra được nhiều màu khác: đỏ + vàng = cam, vàng + lam = lục, lam + đỏ = tím.', { col: '#2f3a6b' }),
  W('hat-bao-hiem', 'hat', '⛑️', 'Mũ bảo hiểm xe đạp', 21, 'Đội mũ bảo hiểm vừa đầu và cài quai mỗi khi đi xe giúp giảm rất nhiều chấn thương đầu nặng khi ngã.', { col: '#f0c232' }),
  W('cape-ao-phao', 'cape', '🦺', 'Áo phao cứu sinh', 21, 'Áo phao giữ đầu em nổi khỏi mặt nước, còn gối cổ giữ mặt ngửa lên để thở. Đi thuyền luôn phải mặc áo phao, kể cả khi biết bơi.', { col: '#ef8530', keepUniform: true }),
  W('glass-3d', 'glasses', '🕶️', 'Kính 3D Đỏ–Xanh', 13, 'Hai mắt em cách nhau khoảng 6 cm nên mỗi mắt thấy hình hơi lệch nhau. Kính đỏ–xanh cho mỗi mắt một hình riêng, rồi não ghép lại thành hình nổi.', { v: 'glass-3d' }),
  W('scarf-huy-chuong', 'scarf', '🥇', 'Huy chương Vàng', 21, 'Việt Nam dự Olympic Toán học quốc tế lần đầu năm 1974 và giành huy chương vàng ngay năm đó.'),
  W('shoe-chan-nhai', 'shoes', '🐸', 'Chân nhái lặn', 13, 'Chân nhái làm mặt đẩy nước rộng ra nên bơi nhanh mà ít tốn sức, giống màng chân của ếch nhái.', { col: '#f0c232' }),
  W('bag-tui-coi', 'pack', '👜', 'Túi cói Nga Sơn', 13, 'Cây cói mọc ở vùng nước lợ cửa sông. Chiếu cói, túi cói Nga Sơn (Thanh Hoá) nổi tiếng khắp nước.', { col: '#e8c391' }),
  W('bag-gau-bong', 'pack', '🧸', 'Ba lô Gấu Bông', 34, 'Khi ngủ đông, tim gấu đập chậm lại, chỉ còn khoảng 8–13 nhịp mỗi phút để tiết kiệm năng lượng suốt mùa lạnh.', { col: '#a8744a' }),
  // ---------- (b) PHƯƠNG TIỆN ----------
  ...BIKE_NAMES.map((n, i) => R('bike-' + i, 'bike', i === 19 ? '🛞' : '🚲', n, { gold: BIKE_GOLD[i] }, i ? 'Xe đạp khắp thế giới — mỗi kiểu kèm một điều thú vị.' : 'Quà tặng khi vào đảo: chiếc xe đạp đầu tiên của em!', { style: i })),
  R('ride-balloon', 'balloon', '🎈', 'Khinh khí cầu', { gold: 89 }, 'Bay lên ngắm toàn cảnh đảo. Phím T.'),
  R('ride-plane', 'plane', '✈️', 'Bằng lái máy bay', { gold: 144 }, 'Lái máy bay cổ điển ở Sân bay Cánh Diều.'),
  R('broom-tap', 'broom', '🧹', 'Chổi Tập Bay', { gold: phiPrice(21, 0) }, 'Ngắn mập, có yên đệm và 2 bánh phụ thăng bằng — chậm, êm, dễ lái. Phím J.'),
  R('broom', 'broom', '🧹', 'Chổi bay gỗ sồi', { gold: phiPrice(21, 1) }, 'Chổi cổ điển gỗ sồi chắc, bay 13 m/s.'),
  R('broom-tre', 'broom', '🎋', 'Chổi Tre Gió Lộng', { gold: phiPrice(21, 2) }, 'Chổi tre quét sân: cán 5 đốt, đuôi 13 que xoè hình quạt. Tre rỗng ruột nên nhẹ, bay 17 m/s.'),
  R('broom-vang', 'broom', '🧹', 'Chổi Đuôi Én cán vàng', { gold: phiPrice(21, 3) }, 'Cán đồng tay nắm xoắn, lông tách đôi như đuôi chim én — lướt gió 21 m/s.'),
  R('broom-sao', 'broom', '🌠', 'Chổi Sao Băng', { gold: phiPrice(21, 4) }, 'Mũi gắn ngôi sao sáng, đuôi như sao chổi — tăng tốc gấp đôi.'),
  R('board-bac', 'board', '🏄', 'Ván bạc bay', { gold: 233 }, 'Lướt là là mặt biển, nhào lộn trên không (phím U). Bạc phản xạ ánh sáng tốt nhất trong mọi kim loại.'),
  // ---------- (d) THÚ CƯNG ----------
  { id: 'pet-meo', tab: 'pet', icon: '🐱', name: 'Mèo mướp', price: { gold: 21 }, desc: 'Mèo ngủ tới 13–16 giờ mỗi ngày!' },
  { id: 'pet-cun', tab: 'pet', icon: '🐶', name: 'Cún Corgi', price: { gold: 21 }, desc: 'Chó Corgi chân ngắn giúp chạy luồn dưới chân đàn bò mà không bị đá.' },
  { id: 'pet-cao', tab: 'pet', icon: '🦊', name: 'Cáo nhỏ', price: { gold: 34 }, desc: 'Cáo nghe được tiếng chuột chạy dưới lớp tuyết.' },
  { id: 'pet-ech', tab: 'pet', icon: '🐸', name: 'Ếch xanh', price: { gold: 13 }, desc: 'Hồi bé là nòng nọc bơi dưới nước.' },
  { id: 'pet-heo', tab: 'pet', icon: '🐷', name: 'Heo con', price: { gold: 21 }, desc: 'Heo rất thông minh — học được mẹo còn nhanh hơn chó!' },
  { id: 'pet-vit', tab: 'pet', icon: '🦆', name: 'Vịt con', price: { gold: 13 }, desc: 'Lông vịt có lớp dầu nên bơi không bị ướt.' },
  { id: 'pet-ga', tab: 'pet', icon: '🐤', name: 'Gà con', price: { gold: 13 }, desc: 'Gà con mổ vỏ trứng chui ra sau khoảng 21 ngày ấp — một số Fibonacci!' },
  { id: 'pet-tho', tab: 'pet', icon: '🐇', name: 'Thỏ nâu', price: { gold: 21 }, desc: 'Răng cửa của thỏ mọc dài suốt đời nên thỏ phải gặm liên tục cho răng mòn bớt.' },
  { id: 'pet-soc', tab: 'pet', icon: '🐿️', name: 'Sóc nâu', price: { gold: 21 }, desc: 'Sóc giấu hạt rồi quên, hạt mọc thành cây — sóc đang "trồng rừng"!' },
  { id: 'pet-rua', tab: 'pet', icon: '🐢', name: 'Rùa núi vàng', price: { gold: 21 }, desc: 'Rùa núi vàng sống trong rừng Việt Nam; mai rùa là xương sườn và xương sống dính liền.' },
  { id: 'pet-cut', tab: 'pet', icon: '🐧', name: 'Chim cánh cụt', price: { gold: 34 }, desc: 'Chim cánh cụt bố ấp trứng trên mu bàn chân suốt mùa đông Nam Cực.' },
  { id: 'pet-de', tab: 'pet', icon: '🐐', name: 'Dê con', price: { gold: 21 }, desc: 'Đồng tử mắt dê hình chữ nhật nằm ngang giúp dê nhìn rộng gần 340°.' },
  { id: 'pet-cua', tab: 'pet', icon: '🦀', name: 'Cua đá', price: { gold: 13 }, desc: 'Cua đi ngang vì các khớp chân gập sang hai bên.' },
  { id: 'pet-ngua', tab: 'pet', icon: '🐴', name: 'Ngựa lùn', price: { gold: 55 }, desc: 'Ngựa ngủ đứng được nhờ khớp chân tự "khoá" lại.' },
  { id: 'pet-buom', tab: 'pet', icon: '🦋', name: 'Bướm phượng vàng', price: { gold: 34 }, desc: 'Bướm nếm vị bằng chân: đậu lên hoa là biết hoa có mật hay không.' },
  { id: 'pet-cu', tab: 'pet', icon: '🦉', name: 'Cú mèo nhỏ', price: { gold: 34 }, desc: 'Bay lượn theo vai em.' },
  { id: 'pet-gau-do', tab: 'pet', icon: '🐾', name: 'Gấu trúc đỏ', price: { gold: 34 }, desc: 'Gấu trúc đỏ có chiếc đuôi xù dài gần bằng thân để giữ ấm và thăng bằng trên cành cây.' },
  { id: 'pet-koala', tab: 'pet', icon: '🐨', name: 'Gấu túi Koala', price: { gold: 34 }, desc: 'Koala ngủ tới 18–20 giờ mỗi ngày vì lá bạch đàn ít năng lượng và tiêu hoá chậm.' },
  { id: 'pet-nhim', tab: 'pet', icon: '🦔', name: 'Nhím gai nhỏ', price: { gold: 21 }, desc: 'Mỗi chú nhím có hơn 5.000 chiếc gai rỗng ruột giúp nhẹ mình mà vẫn tự vệ tốt.' },
  { id: 'pet-cuu', tab: 'pet', icon: '🐑', name: 'Cừu non', price: { gold: 21 }, desc: 'Cừu nhớ được khuôn mặt của khoảng 50 bạn cừu khác suốt nhiều năm liền.' },
  { id: 'pet-ong', tab: 'pet', icon: '🐝', name: 'Ong mật', price: { gold: 13 }, desc: 'Ong mật vỗ cánh khoảng 200 lần mỗi giây và chỉ hướng hoa bằng điệu nhảy số 8.' },
  // ---------- (c) VẬT PHẨM NHẶT ĐƯỢC ----------
  L('shell', '🐚', 'Vỏ sò', 2, 'Vỏ sò được làm từ can-xi các-bô-nát — chất giống đá vôi.'),
  L('conch', '🐚', 'Ốc xà cừ', 5, 'Lớp xà cừ óng ánh vì ánh sáng phản xạ qua nhiều lớp mỏng.'),
  L('pearl', '⚪', 'Ngọc trai', 13, 'Trai bọc hạt cát bằng nhiều lớp xà cừ mà thành ngọc.', 'gem'),
  L('crystal', '🔷', 'Pha lê xanh', 8, 'Pha lê thiên nhiên là thạch anh — có 6 mặt bên.', 'gem'),
  L('ruby', '🔴', 'Hồng ngọc', 13, 'Hồng ngọc đỏ nhờ một chút nguyên tố crôm.', 'gem'),
  L('amber', '🟠', 'Hổ phách', 8, 'Hổ phách là nhựa cây hoá thạch hàng triệu năm.', 'gem'),
  L('herb', '🌿', 'Lá thuốc', 2, 'Lá cây làm thức ăn nhờ quang hợp.'),
  L('mushroom', '🍄', 'Nấm rừng', 3, 'Nấm không phải thực vật: nấm không có diệp lục.'),
  L('flower', '🌸', 'Hoa dại', 2, 'Hoa có màu sặc sỡ để mời ong, bướm tới thụ phấn.'),
  L('feather', '🪶', 'Lông chim', 3, 'Lông chim rỗng ruột nên rất nhẹ.'),
  L('wood', '🪵', 'Khúc gỗ', 2, 'Vòng gỗ: mỗi năm cây thêm một vòng.'),
  L('stone', '🪨', 'Đá cuội', 1, 'Đá cuội tròn nhẵn vì nước suối mài hàng nghìn năm.'),
  L('book', '📘', 'Sách cũ', 5, 'Sách in đầu tiên ở Việt Nam bằng ván khắc gỗ.', 'book'),
  L('scroll', '📜', 'Cuộn giấy dó', 5, 'Giấy dó làm từ vỏ cây dó, bền cả trăm năm.', 'book'),
  L('map-piece', '🗺️', 'Mảnh bản đồ', 8, 'Bản đồ luôn có hướng Bắc ở phía trên.', 'quest'),
  L('key-old', '🗝️', 'Chìa khoá cổ', 13, 'Chìa khoá đồng — đồng là kim loại dẫn điện tốt.', 'quest'),
  // ---------- (e) VẬT PHẨM DÙNG ĐƯỢC (đợt 3) ----------
  U('use-bong-bay', '🎈', 'Bong bóng bay', 5, 3, 'Bóng bơm khí heli nhẹ hơn không khí nên bay lên. Ngoài đời đừng thả bóng bay: vỏ bóng rơi xuống biển thành rác, rùa biển tưởng là sứa nên ăn phải.'),
  U('use-den-troi', '🪔', 'Đèn trời', 8, 2, 'Không khí nóng nhẹ hơn không khí lạnh nên đèn bay lên, giống khinh khí cầu. **Chỉ thả trong game!** Ngoài đời đèn trời mang lửa, rơi xuống gây cháy rừng, cháy nhà, nên nhiều nơi cấm thả.'),
  U('use-phao-giay', '🎉', 'Pháo giấy', 3, 5, 'Khí nén trong ống bị giữ chặt. Khi giật dây, khí bung ra cùng lúc và đẩy giấy màu bay xa.'),
  U('use-banh-trung-thu', '🥮', 'Bánh trung thu', 8, 2, 'Bánh trung thu tròn như trăng rằm, là dịp cả nhà sum họp. Ăn vừa phải thôi: một chiếc bánh nướng nhiều năng lượng gần bằng 2 bát cơm.'),
  U('use-hat-giong-hoa', '🌻', 'Hạt giống hướng dương', 5, 3, 'Hạt trên bông hướng dương xếp thành các đường xoắn ốc, đếm được 34 đường xoắn theo một chiều và 55 đường theo chiều kia. Đó là hai số Fibonacci!'),
  U('use-xa-phong', '🧼', 'Bong bóng xà phòng', 3, 5, 'Bong bóng luôn tròn, vì hình cầu chứa được nhiều khí nhất với ít màng nhất. Màng xà phòng mỏng nên ánh sáng phản xạ hai mặt tạo ra màu cầu vồng.'),
  U('use-but-cau-vong', '🖍️', 'Bút màu cầu vồng', 5, 3, 'Ánh nắng đi qua giọt mưa bị tách ra 7 màu. Cầu vồng luôn hiện ở phía đối diện với Mặt Trời.'),
  U('use-chuong-gio', '🎐', 'Chuông gió', 5, 3, 'Ống ngắn kêu cao, ống dài kêu trầm. Người làm chuông cắt 5 ống dài ngắn khác nhau để ra 5 nốt Đô, Rê, Mi, Son, La.'),
];
export const ITEM = Object.fromEntries(ITEMS.map(x => [x.id, x]));

// ---------- BẢNG GIÁ NÂNG CẤP LẶP THEO φ (phiPrice(base, tier)) ----------
const UP = (key, icon, name, base, maxTier, desc, bonus) => ({
  id: 'up-' + key, key, icon, name, base, maxTier, desc, bonus,
  prices: Array.from({ length: maxTier }, (_, tier) => phiPrice(base, tier)),
});
export const UPGRADES = [
  UP('cap', '🎒', 'Mở rộng cặp sách', 55, CAP_UP.length, 'Tăng sức chứa cặp từ 21 → 34 → 55 → 89 → 144 ô theo dãy Fibonacci.', 'Mỗi bậc tăng sức chứa ×φ để mang thêm nhiều vật phẩm nhặt được.'),
  UP('broom', '🧹', 'Nâng cấp chổi bay', 34, 5, 'Cân chỉnh cán gỗ & đuôi lông theo khí động học — chổi bay êm, leo cao nhẹ nhàng.', 'Mỗi bậc tăng lực nâng & độ ổn định (+8% êm ái khi bay).'),
  UP('pet', '🐾', 'Huấn luyện thú cưng', 21, 5, 'Rèn sự nhanh nhẹn và khứu giác cho bạn nhỏ đi cùng em khắp đảo.', 'Mỗi bậc tăng tốc độ chạy theo & thêm cơ hội nhặt quà nhỏ.'),
  UP('farm', '🌱', 'Nâng cấp trang trại & vườn', 34, 5, 'Bồi đắp đất phù sa, hệ thống tưới nhỏ giọt và giống cây khoẻ mạnh.', 'Mỗi bậc giúp vườn xanh tốt hơn, tăng sản lượng thu hoạch.'),
  UP('home', '🏡', 'Nâng cấp & mở rộng nhà', 55, 5, 'Trang trí góc học tập ấm cúng, đèn sao, kệ sách và ban công thoáng mát.', 'Mỗi bậc mở thêm chi tiết trang trí ấm áp cho ngôi nhà.'),
];
export const UPGRADE_MAP = Object.fromEntries(UPGRADES.map(u => [u.key, u]));

// ---------- NGUỒN TIÊU ĐỒNG VÀNG NHẸ NHÀNG (SINKS) CHO TRẺ EM ----------
const SK = (id, kind, icon, name, gold, desc, extra = {}) => ({ id, kind, icon, name, price: { gold }, pack: extra.pack || 1, desc, ...extra });
export const SINKS = [
  // Tặng quà NPC (tăng thiện cảm trong island.npcMem + nhận XP nhẹ)
  SK('sink-gift-tea', 'gift', '🍵', 'Trà sen ấm tặng bạn', 5, 'Tách trà sen thơm dịu gửi tặng thầy cô hoặc bạn bè trên đảo (+1 thân thiết, +2 XP).', { affection: 1, xp: 2 }),
  SK('sink-gift-flower', 'gift', '💐', 'Bó hoa Đà Lạt tươi', 8, 'Bó hoa tươi hái từ vườn Đà Lạt tặng thầy cô & người dân (+2 thân thiết, +3 XP).', { affection: 2, xp: 3 }),
  SK('sink-gift-cake', 'gift', '🥮', 'Hộp bánh đặc sản đảo', 13, 'Hộp bánh thơm ngon chia sẻ niềm vui với bạn thân trên đảo (+3 thân thiết, +5 XP).', { affection: 3, xp: 5 }),
  // Mua hạt giống & nguyên liệu trang trí vườn/nhà
  SK('sink-seed-carrot', 'garden', '🥕', 'Hạt giống Cà rốt ×3', 5, 'Gieo hạt cà rốt giàu vitamin A cho luống rau xanh tốt (+3 hạt giống, +2 XP).', { pack: 3, xp: 2 }),
  SK('sink-seed-sunflower', 'garden', '🌻', 'Hạt giống Hướng dương ×3', 8, 'Gieo hoa hướng dương xếp hạt theo xoắn ốc Fibonacci 34/55 (+3 hạt dùng ngay trong cặp, +3 XP).', { pack: 3, xp: 3, useItemId: 'use-hat-giong-hoa' }),
  SK('sink-decor-lantern', 'decor', '🏮', 'Đèn lồng trang trí hiên', 8, 'Đèn lồng giấy ấm áp treo trước hiên nhà hoặc lối vào vườn (+1 món trang trí, +3 XP).', { xp: 3 }),
  SK('sink-decor-pot', 'decor', '🪴', 'Chậu cây & sỏi vườn', 13, 'Chậu cây xanh kèm đá cuội trang trí lối đi sân vườn (+1 món trang trí, +5 XP).', { xp: 5 }),
  SK('sink-decor-frame', 'decor', '🖼️', 'Khung tranh & đèn sao', 21, 'Trang trí góc học tập trong nhà bằng khung tranh và dải đèn sao (+1 món trang trí, +8 XP).', { xp: 8 }),
  // Vé tàu / phà nhanh
  SK('sink-ticket-train', 'ticket', '🚂', 'Vé tàu nhanh Pha Lê', 5, 'Lên chuyến tàu tốc hành tới Ga Tàu Pha Lê hoặc Ga Học viện ngay lập tức.', { dest: 'train', xp: 1 }),
  SK('sink-ticket-ferry', 'ticket', '⛴️', 'Vé phà nhanh Vịnh Én – Học viện', 8, 'Đi phà nhanh qua vịnh tới Học viện Pha Lê hoặc Vịnh Én không cần chờ đợi.', { dest: 'ferry', xp: 2 }),
  SK('sink-ticket-pass', 'ticket', '🎫', 'Vé thông hành ngày (Tàu + Phà)', 21, 'Đi tàu & phà nhanh miễn phí suốt hôm nay — tiện lợi khi khám phá toàn đảo!', { dest: 'pass', xp: 5 }),
];
export const SINK_MAP = Object.fromEntries(SINKS.map(s => [s.id, s]));

// gói kim cương: cấu hình thật ở server (biến môi trường GEM_PACKS); đây chỉ là mặc định để hiển thị khi chưa hỏi được server
export const GEM_PACKS = [{ id: 'gem-21', gems: 21, price: 10000 }, { id: 'gem-55', gems: 55, price: 22000 }, { id: 'gem-144', gems: 144, price: 49000 }];
