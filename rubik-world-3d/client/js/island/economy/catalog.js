// economy/catalog.js — DANH MỤC HÀNG HOÁ dùng chung client + server (server/economy.js đọc file này để kiểm giá — chỉ dữ liệu, không import).
// Tiền tệ: 🪙 ĐỒNG VÀNG (kiếm khi chơi) · 💎 KIM CƯƠNG HỒNG (chỉ có khi bố mẹ nạp qua cổng phụ huynh hoặc chủ game tặng).
// Giá theo dãy Fibonacci; chơi đủ là mua được đa số đồ bằng đồng vàng — món 💎 chỉ là đồ trang trí đặc biệt, không mạnh hơn.
// Không có hộp quà may rủi: mọi món đều thấy rõ giá và biết chắc mình nhận được gì.
// tab: wear (đồ mặc) · ride (phương tiện) · pet (thú cưng) · loot (vật phẩm nhặt được: sell = giá bán lại)
export const START_GOLD = 34;           // tài khoản mới
export const FREE = ['bike-0'];          // tặng sẵn: Xe đạp đi học
export const CAP0 = 21;                  // sức chứa cặp ban đầu (ô), nâng bằng đồng vàng
export const CAP_UP = [{ cap: 34, gold: 55 }, { cap: 55, gold: 144 }, { cap: 89, gold: 377 }];
const W = (id, slot, icon, name, gold, desc, x = {}) => ({ id, tab: 'wear', slot, icon, name, price: { gold }, desc, ...x });
const R = (id, kind, icon, name, price, desc, x = {}) => ({ id, tab: 'ride', kind, icon, name, price, desc, ...x });
const L = (id, icon, name, sell, desc, kind = 'nl') => ({ id, tab: 'loot', icon, name, sell, desc, kind });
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
  // ---------- (b) PHƯƠNG TIỆN ----------
  ...BIKE_NAMES.map((n, i) => R('bike-' + i, 'bike', i === 19 ? '🛞' : '🚲', n, { gold: BIKE_GOLD[i] }, i ? 'Xe đạp khắp thế giới — mỗi kiểu kèm một điều thú vị.' : 'Quà tặng khi vào đảo: chiếc xe đạp đầu tiên của em!', { style: i })),
  R('ride-balloon', 'balloon', '🎈', 'Khinh khí cầu', { gold: 89 }, 'Bay lên ngắm toàn cảnh đảo. Phím T.'),
  R('ride-plane', 'plane', '✈️', 'Bằng lái máy bay', { gold: 144 }, 'Lái máy bay cổ điển ở Sân bay Cánh Diều.'),
  R('broom-tap', 'broom', '🧹', 'Chổi Tập Bay', { gold: 21 }, 'Ngắn mập, có yên đệm và 2 bánh phụ thăng bằng — chậm, êm, dễ lái. Phím J.'),
  R('broom', 'broom', '🧹', 'Chổi bay gỗ sồi', { gold: 34 }, 'Chổi cổ điển gỗ sồi chắc, bay 13 m/s.'),
  R('broom-tre', 'broom', '🎋', 'Chổi Tre Gió Lộng', { gold: 55 }, 'Chổi tre quét sân: cán 5 đốt, đuôi 13 que xoè hình quạt. Tre rỗng ruột nên nhẹ, bay 17 m/s.'),
  R('broom-vang', 'broom', '🧹', 'Chổi Đuôi Én cán vàng', { gold: 89 }, 'Cán đồng tay nắm xoắn, lông tách đôi như đuôi chim én — lướt gió 21 m/s.'),
  R('broom-sao', 'broom', '🌠', 'Chổi Sao Băng', { gold: 144 }, 'Mũi gắn ngôi sao sáng, đuôi như sao chổi — tăng tốc gấp đôi.'),
  R('board-bac', 'board', '🏄', 'Ván bạc bay', { gold: 233 }, 'Lướt là là mặt biển, nhào lộn trên không (phím U). Bạc phản xạ ánh sáng tốt nhất trong mọi kim loại.'),
  // ---------- (d) THÚ CƯNG ----------
  { id: 'pet-meo', tab: 'pet', icon: '🐱', name: 'Mèo mướp', price: { gold: 21 }, desc: 'Mèo ngủ tới 13–16 giờ mỗi ngày!' },
  { id: 'pet-cun', tab: 'pet', icon: '🐶', name: 'Cún Shiba', price: { gold: 21 }, desc: 'Giống chó cổ của Nhật Bản.' },
  { id: 'pet-cao', tab: 'pet', icon: '🦊', name: 'Cáo nhỏ', price: { gold: 34 }, desc: 'Cáo nghe được tiếng chuột chạy dưới lớp tuyết.' },
  { id: 'pet-ech', tab: 'pet', icon: '🐸', name: 'Ếch xanh', price: { gold: 13 }, desc: 'Hồi bé là nòng nọc bơi dưới nước.' },
  { id: 'pet-heo', tab: 'pet', icon: '🐷', name: 'Heo con', price: { gold: 21 }, desc: 'Heo rất thông minh — học được mẹo còn nhanh hơn chó!' },
  { id: 'pet-vit', tab: 'pet', icon: '🦆', name: 'Vịt con', price: { gold: 13 }, desc: 'Lông vịt có lớp dầu nên bơi không bị ướt.' },
  { id: 'pet-ga', tab: 'pet', icon: '🐤', name: 'Gà con', price: { gold: 13 }, desc: 'Gà con mổ vỏ trứng chui ra sau khoảng 21 ngày ấp — một số Fibonacci!' },
  { id: 'pet-cu', tab: 'pet', icon: '🦉', name: 'Cú mèo nhỏ', price: { gold: 34 }, desc: 'Bay lượn theo vai em.' },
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
];
export const ITEM = Object.fromEntries(ITEMS.map(x => [x.id, x]));
// gói kim cương: cấu hình thật ở server (biến môi trường GEM_PACKS); đây chỉ là mặc định để hiển thị khi chưa hỏi được server
export const GEM_PACKS = [{ id: 'gem-21', gems: 21, price: 10000 }, { id: 'gem-55', gems: 55, price: 22000 }, { id: 'gem-144', gems: 144, price: 49000 }];
