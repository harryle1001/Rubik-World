// ================= v78l · MÀN CHƠI 1/3: bảng dữ liệu 6 chương × (3 màn + Thử thách trí tuệ) + ngân hàng câu đố =================
// Thêm màn: thêm một dòng vào V78L_LV (id, ch, type, title, hint, star + dữ liệu riêng của kiểu màn). Kiểu màn: maze · push · run · quiz · rubik · boss.
// Ký hiệu bản đồ (mỗi chuỗi là một hàng ô):
//  chung: '#' tường · '.' nền · 'S' chỗ đứng đầu · 'E' cổng ra
//  maze : '*' mảnh màu (nhặt hết mới mở cổng) · 'y','r','b','g' chìa khoá màu · 'Y','R','B','G' cửa màu · 'x' công tắc · 'D' cửa công tắc đóng / 'd' mở
//  push : khối màu chữ thường 'w','y','o','r','g','b' → đẩy vào ô cùng màu chữ hoa 'W','Y','O','R','G','B'
//  run  : '~' nước · 'o' đá bước · '=' cầu sụp theo nhịp · 'C' điểm lưu · 'h'/'v' Sương Xám trôi ngang/dọc
// Sao (star): by = 'time' (giây) | 'steps' (bước) | 'moves' (lượt xoay) | 'correct' (câu đúng). s3/s2: ngưỡng 3 sao / 2 sao; hoàn thành = 1 sao.
// Độ khó tăng theo bậc φ: V78L_D(ch) = φ^((ch−1)/2) → 1 · 1,27 · 1,62 · 2,06 · 2,62 · 3,33 (tốc độ sương, nhịp cầu, giờ đố).
const V78L_PHI = 1.61803;
function V78L_D(ch){ return Math.pow(V78L_PHI, (ch - 1)/2); }
const V78L_CH = [null,
  {n:'Trắng',      k:'W', region:'Đồi Mây Trắng',       main:'#f4f2e8', floor:'#e4ebf4', floor2:'#d8e2ee', wall:'#7f95b4', top:'#a9bbd4', bg:'#c3d2e6', ink:'#24324a', water:'#7cb6e8'},
  {n:'Vàng',       k:'Y', region:'Cánh Đồng Nắng',      main:'#ffd23f', floor:'#f5e6ad', floor2:'#eedb93', wall:'#b98a24', top:'#e2b23e', bg:'#f3d475', ink:'#3a2a06', water:'#6db4e0'},
  {n:'Cam',        k:'O', region:'Rừng Lá Cam',         main:'#ff8c2a', floor:'#f5d6b4', floor2:'#eec79e', wall:'#a9521b', top:'#dc7631', bg:'#eea566', ink:'#3a1c06', water:'#5fa9d8'},
  {n:'Đỏ',         k:'R', region:'Thung Lũng Hoa Đỏ',   main:'#e8413c', floor:'#f4d3cb', floor2:'#ecc3b9', wall:'#9c2c2c', top:'#cc4842', bg:'#e48f86', ink:'#3d0f0d', water:'#5aa3d6'},
  {n:'Xanh lá',    k:'G', region:'Rừng Xanh Lá',        main:'#3cb371', floor:'#d2ebc8', floor2:'#c2e2b6', wall:'#2b754a', top:'#43a467', bg:'#84c797', ink:'#0e2f1a', water:'#4f9fd4'},
  {n:'Xanh dương', k:'B', region:'Biển Xanh Dương',     main:'#3a8dde', floor:'#d3e4f6', floor2:'#c0d8f1', wall:'#285c9a', top:'#4683cc', bg:'#7eb0e3', ink:'#0b2140', water:'#2f7fcf'}
];
const V78L_COL = {W:'#f7f7f2', Y:'#ffd23f', O:'#ff8c2a', R:'#e8413c', G:'#3cb371', B:'#3a8dde'};
const V78L_COLN = {W:'trắng', Y:'vàng', O:'cam', R:'đỏ', G:'xanh lá', B:'xanh dương'};
const V78L_LV = [
  // ---------- CHƯƠNG 1 · TRẮNG · Đồi Mây Trắng (học cách chơi) ----------
  {id:'c1-1', ch:1, type:'maze', title:'Lối Mây Trắng', hint:'Nhặt 3 mảnh màu trắng rồi đi tới cổng sáng.', star:{by:'time', s3:30, s2:60}, map:[
    '#########',
    '#S..#..*#',
    '#.#.#.#.#',
    '#.#...#.#',
    '#.#####.#',
    '#*..#...#',
    '###.#.###',
    '#E....*.#',
    '#########']},
  {id:'c1-2', ch:1, type:'push', title:'Khối Tuyết Lăn', hint:'Đẩy khối màu vào ô cùng màu. Đi sát khối rồi bước tới để đẩy.', star:{by:'steps', s3:9, s2:16}, map:[
    '########',
    '#......#',
    '#.S.y.Y#',
    '#......#',
    '#..b...#',
    '#..B...#',
    '########']},
  {id:'c1-3', ch:1, type:'quiz', title:'Câu Đố Trên Mây', hint:'Mỗi câu đúng thắp sáng một viên pha lê.', subj:['toan','tv'], n:5, tier:1, sec:16, star:{by:'correct', s3:5, s2:3}},
  {id:'c1-boss', ch:1, type:'boss', title:'Thử Thách Trí Tuệ: Mặt Trắng', hint:'Bóng Xám muốn đố em 3 câu đố. Giải hết để lấy lại Mặt Trắng!', star:{by:'time', s3:75, s2:140},
    say:['Bạn là học sinh mới à? Mình là Bóng Xám… Giải thử câu đố của mình xem.', 'Ồ… bạn làm được rồi. Còn câu nữa nhé!', 'Câu cuối đây. Mình cá là khó lắm…', 'Mặt Trắng đây. Lâu lắm rồi mới có người chịu chơi với mình…'],
    stages:[
      {type:'quiz', subj:['toan'], n:3, tier:1, sec:18},
      {type:'rubik', n:3, target:['WYW','YWY','WYW'], scramble:1},
      {type:'maze', map:['#######','#S..*.#','#.###.#','#.#*..#','#.#.###','#...E.#','#######']}]},

  // ---------- CHƯƠNG 2 · VÀNG · Cánh Đồng Nắng ----------
  {id:'c2-1', ch:2, type:'run', title:'Cánh Đồng Sương', hint:'Né Sương Xám đang trôi. Chạm sương thì về cờ điểm lưu — không sao cả!', fog:1.5, star:{by:'time', s3:22, s2:45}, map:[
    '###########',
    '#S...h....#',
    '#.........#',
    '#####.#####',
    '#C.....v..#',
    '#.........#',
    '#####.#####',
    '#...h....E#',
    '###########']},
  {id:'c2-2', ch:2, type:'rubik', title:'Mặt Trời Xoay', hint:'Xoay hàng, xoay cột cho giống hình mẫu. Chạm mũi tên ở mép để xoay.', n:3, target:['YWY','WYW','YWY'], scramble:2, star:{by:'moves', s3:2, s2:5}},
  {id:'c2-3', ch:2, type:'maze', title:'Mê Cung Lúa Chín', hint:'Cổng ra bị cửa vàng chặn. Tìm chìa khoá vàng trước nhé!', star:{by:'time', s3:45, s2:85}, map:[
    '###########',
    '#S..#...*.#',
    '#.#.#.###.#',
    '#.#...#y#.#',
    '#.#####.#.#',
    '#*......#.#',
    '###.###.#.#',
    '#...#*..#.#',
    '#.#.#####Y#',
    '#*#.....YE#',
    '###########']},
  {id:'c2-boss', ch:2, type:'boss', title:'Thử Thách Trí Tuệ: Mặt Vàng', hint:'Bóng Xám giấu Mặt Vàng sau 3 câu đố.', star:{by:'time', s3:90, s2:170},
    say:['Lại là bạn à? Lần này mình chuẩn bị kỹ rồi đấy!', 'Hừm… bạn đẩy khối khéo ghê.', 'Câu cuối: đi qua cánh đồng sương của mình!', 'Mặt Vàng đây… Nắng ấm thật. Mình hơi… thích bạn rồi.'],
    stages:[
      {type:'push', map:['#######','#S....#','#.yy..#','#.....#','#.YY..#','#######']},
      {type:'quiz', subj:['tv','kh'], n:4, tier:1, sec:16},
      {type:'run', fog:1.6, map:['#########','#S..h...#','#.......#','###.#####','#...v..E#','#########']}]},

  // ---------- CHƯƠNG 3 · CAM · Rừng Lá Cam ----------
  {id:'c3-1', ch:3, type:'push', title:'Kho Lá Cam', hint:'Ba khối màu, ba ô màu. Đừng đẩy khối vào góc tường nhé!', star:{by:'steps', s3:50, s2:75}, map:[
    '#########',
    '#...#...#',
    '#.o...O.#',
    '#S.r#.R.#',
    '#.o.#.O.#',
    '#...#...#',
    '#########']},
  {id:'c3-2', ch:3, type:'quiz', title:'Lớp Khoa Học Trong Rừng', hint:'Trả lời nhanh các câu khoa học để thắp sáng rừng cam.', subj:['kh'], n:6, tier:2, sec:15, star:{by:'correct', s3:6, s2:4}},
  {id:'c3-3', ch:3, type:'run', title:'Sông Lá Rơi', hint:'Bước trên đá để qua sông. Cầu gỗ sụp theo nhịp — đợi cầu hiện rồi đi!', fog:1.4, beat:2.6, star:{by:'time', s3:30, s2:60}, map:[
    '###########',
    '#S...h...C#',
    '#.........#',
    '#~~=~~~o~~#',
    '#~~=~~~o~~#',
    '#~~=~~~==~#',
    '#C.......C#',
    '#...v.....#',
    '#.......E.#',
    '###########']},
  {id:'c3-boss', ch:3, type:'boss', title:'Thử Thách Trí Tuệ: Mặt Cam', hint:'Bóng Xám đố em xoay hình, tìm đường và trả lời câu hỏi.', star:{by:'time', s3:110, s2:200},
    say:['Bạn tới tận rừng cam à… Thử hình xoay của mình đi!', 'Công tắc này đóng mở cửa đấy. Nghĩ kỹ nhé.', 'Cuối cùng: vài câu hỏi khó!', 'Mặt Cam đây. Bạn biết không… lần đầu mình được cười đấy.'],
    stages:[
      {type:'rubik', n:3, target:['OWO','WWW','OWO'], scramble:3},
      {type:'maze', map:['#########','#S..D..E#','#.#######','#.x.#*..#','###.#.#.#','#*..d...#','#########']},
      {type:'quiz', subj:['toan','kh'], n:4, tier:2, sec:15}]},

  // ---------- CHƯƠNG 4 · ĐỎ · Thung Lũng Hoa Đỏ ----------
  {id:'c4-1', ch:4, type:'maze', title:'Công Tắc Hoa Đỏ', hint:'Mỗi lần dẫm công tắc, cửa đóng thì mở, cửa mở thì đóng. Có cả chìa khoá đỏ!', star:{by:'time', s3:45, s2:80}, map:[
    '###########',
    '#S..D...*.#',
    '#.##d####.#',
    '#x.#..*#..#',
    '##.##.##.##',
    '#*.D..r..*#',
    '##.#####.##',
    '#..d.x#...#',
    '#.###.#.###',
    '#*....#R*E#',
    '###########']},
  {id:'c4-2', ch:4, type:'rubik', title:'Hoa Văn Đỏ', hint:'Ghép hình hoa văn ba màu theo mẫu.', n:3, target:['RWR','WYW','RWR'], scramble:3, star:{by:'moves', s3:3, s2:8}},
  {id:'c4-3', ch:4, type:'quiz', title:'Dòng Sông Lịch Sử', hint:'Lịch sử và địa lý Việt Nam — mỗi câu đúng nở một bông hoa.', subj:['ls'], n:6, tier:2, sec:15, star:{by:'correct', s3:6, s2:4}},
  {id:'c4-boss', ch:4, type:'boss', title:'Thử Thách Trí Tuệ: Mặt Đỏ', hint:'Bóng Xám đố em đẩy khối, né sương và trả lời câu hỏi.', star:{by:'time', s3:130, s2:230},
    say:['Mình… không muốn trả Mặt Đỏ đâu. Nhưng nếu bạn thắng thì…', 'Sương của mình hơi lạnh. Bạn né được không?', 'Câu hỏi cuối về đất nước mình nhé.', 'Mặt Đỏ ấm như trái tim vậy. Cảm ơn bạn đã kiên nhẫn với mình.'],
    stages:[
      {type:'push', map:['########','#..#...#','#.r..R.#','#S.##..#','#.r..R.#','#......#','########']},
      {type:'run', fog:1.5, beat:2.4, map:['##########','#S..h....#','#~~=~~o~~#','#C......v#','#.h......#','#~~o~~=~~#','#.......E#','##########']},
      {type:'quiz', subj:['ls','tv'], n:4, tier:2, sec:14}]},

  // ---------- CHƯƠNG 5 · XANH LÁ · Rừng Xanh Lá ----------
  {id:'c5-1', ch:5, type:'run', title:'Rừng Sương Mù', hint:'Nhiều Sương Xám hơn rồi. Quan sát nhịp trôi rồi mới đi nhé.', fog:1.3, beat:2.4, star:{by:'time', s3:30, s2:60}, map:[
    '###########',
    '#S..h.....#',
    '#.........#',
    '###.###.###',
    '#C..v..h..#',
    '#.........#',
    '#~~=~~o~~~#',
    '#~~=~~o=~~#',
    '#C.......v#',
    '#.h.....E.#',
    '###########']},
  {id:'c5-2', ch:5, type:'push', title:'Khối Rêu Xanh', hint:'Khối xanh lá về ô xanh lá, khối xanh dương về ô xanh dương.', star:{by:'steps', s3:32, s2:52}, map:[
    '##########',
    '#S..#....#',
    '#.gg#.##.#',
    '#...G..G.#',
    '##.###.#.#',
    '#..b...B.#',
    '#........#',
    '##########']},
  {id:'c5-3', ch:5, type:'quiz', title:'Lớp Tiếng Anh Dưới Tán Lá', hint:'English time! Chọn nghĩa đúng thật nhanh.', subj:['ta'], n:7, tier:2, sec:14, star:{by:'correct', s3:7, s2:5}},
  {id:'c5-boss', ch:5, type:'boss', title:'Thử Thách Trí Tuệ: Mặt Xanh Lá', hint:'Bóng Xám đố em mê cung, hình xoay và câu đố.', star:{by:'time', s3:150, s2:260},
    say:['Bạn ơi… mình kể bạn nghe: mình xám vì chẳng ai chơi cùng.', 'Hình xoay này mình tự nghĩ ra đấy!', 'Câu đố cuối. Mình mong bạn thắng… thật đấy.', 'Mặt Xanh Lá đây. Rừng lại xanh rồi. Mình thấy nhẹ nhõm quá.'],
    stages:[
      {type:'maze', map:['#########','#S.g#..*#','#.#.#.#.#','#.#...#.#','####G####','#*.....E#','#########']},
      {type:'rubik', n:3, target:['GGB','GBG','BGG'], scramble:4},
      {type:'quiz', subj:['ta','kh'], n:5, tier:2, sec:13}]},

  // ---------- CHƯƠNG 6 · XANH DƯƠNG · Biển Xanh Dương ----------
  {id:'c6-1', ch:6, type:'maze', title:'Mê Cung San Hô', hint:'Hai chìa khoá, hai cửa màu và một công tắc. Em là nhà thám hiểm biển!', star:{by:'time', s3:50, s2:90}, map:[
    '#############',
    '#S..#...#..*#',
    '#.#.#.#.#.#.#',
    '#.#...#...#.#',
    '#.#####.###.#',
    '#*..b.#.D...#',
    '###.#.#.#####',
    '#...#x..#.*.#',
    '#.#######R#.#',
    '#*..d..rB.#E#',
    '#############']},
  {id:'c6-2', ch:6, type:'push', title:'Bến Cảng Khối Màu', hint:'Chỉ có một lối giữa hai kho. Tính trước rồi hãy đẩy!', star:{by:'steps', s3:46, s2:72}, map:[
    '##########',
    '###..#####',
    '#..b.#..B#',
    '#S.y....Y#',
    '#..b.#..B#',
    '###..#####',
    '##########']},
  {id:'c6-3', ch:6, type:'run', title:'Cầu Sóng Biển', hint:'Sóng nhấp nhô làm cầu sụp theo nhịp. Bình tĩnh và đếm nhịp nhé!', fog:1.2, beat:2.2, star:{by:'time', s3:35, s2:70}, map:[
    '###########',
    '#S..h....C#',
    '#~~=~~~=~~#',
    '#~~=~~~=~~#',
    '#C..v.h...#',
    '#.........#',
    '#~=~~o~~=~#',
    '#~=~~o~~=~#',
    '#C..h...v.#',
    '#........E#',
    '###########']},
  {id:'c6-boss', ch:6, type:'boss', title:'Thử Thách Trí Tuệ Cuối Cùng', hint:'Câu đố cuối cùng của Bóng Xám. Ghép lại Khối Rubik Ánh Sáng!', star:{by:'time', s3:200, s2:340},
    say:['Đây là câu đố cuối cùng… Sau đó mình sẽ lại một mình sao?', 'Bạn vẫn kiên nhẫn với mình. Lạ thật…', 'Mình đã giấu mảnh cuối thật kỹ…', 'Câu cuối cùng đây. Mình không đố khó nữa đâu.', 'Bạn thắng rồi! Khối Rubik Ánh Sáng đã trọn vẹn. Mình… làm bạn với bạn được không?'],
    stages:[
      {type:'quiz', subj:['toan','tv','kh','ls','ta'], n:5, tier:2, sec:14},
      {type:'rubik', n:4, target:['BBBB','BWWB','BWWB','BBBB'], scramble:4},
      {type:'push', map:['########','#S.....#','#.bb.#.#','#..#...#','#.B..B.#','########']},
      {type:'run', fog:1.4, beat:2.4, map:['##########','#S..h...C#','#~~=~~o~~#','#~~=~~o~~#','#C..v...E#','##########']}]}
];
const V78L_BY = {}; V78L_LV.forEach(L => { V78L_BY[L.id] = L; });
// ---------- ngân hàng câu đố: [câu hỏi, đáp án đúng, sai 1, sai 2, sai 3] · tier 1 = lớp 1–3, tier 2 = lớp 4–7 ----------
const V78L_SUBJ = {toan:'Toán', tv:'Tiếng Việt', kh:'Khoa học', ls:'Lịch sử – Địa lý', ta:'Tiếng Anh'};
const V78L_Q = {
  toan:[[], [
    ['Hình vuông có mấy cạnh bằng nhau?', '4', '3', '5', '6'],
    ['1 giờ bằng bao nhiêu phút?', '60 phút', '100 phút', '30 phút', '24 phút'],
    ['Một tuần có mấy ngày?', '7 ngày', '5 ngày', '6 ngày', '10 ngày'],
    ['Số chẵn nhỏ nhất có hai chữ số là?', '10', '12', '11', '20'],
    ['Hình tam giác có mấy góc?', '3', '4', '2', '5'],
    ['Số liền sau của 99 là?', '100', '98', '101', '90']
  ], [
    ['1 km bằng bao nhiêu mét?', '1000 m', '100 m', '10 m', '10 000 m'],
    ['Chu vi hình vuông cạnh 5 cm là?', '20 cm', '25 cm', '10 cm', '15 cm'],
    ['Diện tích hình chữ nhật dài 6 cm, rộng 4 cm là?', '24 cm²', '20 cm²', '10 cm²', '48 cm²'],
    ['1/4 của 100 là?', '25', '40', '20', '50'],
    ['Tổng ba góc trong một tam giác là?', '180°', '90°', '360°', '270°'],
    ['Số nguyên tố nhỏ nhất là?', '2', '1', '3', '0'],
    ['Số La Mã X là số mấy?', '10', '5', '100', '50']
  ]],
  tv:[[], [
    ['Từ nào viết đúng chính tả?', 'sạch sẽ', 'xạch sẽ', 'sạch xẽ', 'xạch xẽ'],
    ['Từ trái nghĩa với "cao" là?', 'thấp', 'to', 'dài', 'xa'],
    ['Từ cùng nghĩa với "chăm chỉ" là?', 'siêng năng', 'lười biếng', 'vui vẻ', 'buồn bã'],
    ['Chữ cái đầu câu phải viết thế nào?', 'Viết hoa', 'Viết thường', 'Viết nghiêng', 'Viết thật nhỏ'],
    ['Cuối câu hỏi ta đặt dấu gì?', 'Dấu chấm hỏi', 'Dấu chấm', 'Dấu phẩy', 'Dấu hai chấm'],
    ['Từ nào chỉ màu sắc?', 'xanh lam', 'chạy nhảy', 'cái bàn', 'ca hát']
  ], [
    ['Từ nào là động từ?', 'chạy', 'đẹp', 'cái bàn', 'xanh'],
    ['Từ nào là từ láy?', 'lấp lánh', 'bàn ghế', 'sách vở', 'cây cối'],
    ['"Mặt trời như quả cầu lửa" dùng biện pháp gì?', 'So sánh', 'Nhân hoá', 'Đảo ngữ', 'Điệp từ'],
    ['"Uống nước nhớ nguồn" khuyên ta điều gì?', 'Biết ơn', 'Tiết kiệm nước', 'Chăm tập thể dục', 'Đi học đúng giờ'],
    ['Từ nào là tính từ?', 'chăm chỉ', 'học sinh', 'viết', 'quyển vở'],
    ['Truyện "Thánh Gióng" thuộc thể loại nào?', 'Truyền thuyết', 'Truyện cười', 'Thơ lục bát', 'Truyện khoa học']
  ]],
  kh:[[], [
    ['Cây xanh cần gì để quang hợp?', 'Ánh sáng', 'Bóng tối', 'Muối', 'Cát'],
    ['Nước sôi ở bao nhiêu độ C?', '100°C', '50°C', '0°C', '200°C'],
    ['Nước đá tan thành nước gọi là gì?', 'Nóng chảy', 'Đông đặc', 'Ngưng tụ', 'Bay hơi'],
    ['Con vật nào đẻ trứng?', 'Con gà', 'Con chó', 'Con mèo', 'Con bò'],
    ['Bộ phận nào giúp ta thở?', 'Phổi', 'Dạ dày', 'Gan', 'Xương'],
    ['Mặt Trời mọc ở hướng nào?', 'Hướng Đông', 'Hướng Tây', 'Hướng Nam', 'Hướng Bắc']
  ], [
    ['Nước đông đặc ở bao nhiêu độ C?', '0°C', '100°C', '10°C', '37°C'],
    ['Khi quang hợp, cây hút khí nào?', 'Khí các-bô-níc', 'Khí ô-xi', 'Khí ni-tơ', 'Khí heli'],
    ['Tim có nhiệm vụ gì?', 'Bơm máu đi khắp cơ thể', 'Tiêu hoá thức ăn', 'Lọc không khí', 'Giữ thăng bằng'],
    ['Hành tinh lớn nhất Hệ Mặt Trời?', 'Sao Mộc', 'Trái Đất', 'Sao Hoả', 'Sao Thuỷ'],
    ['Vật nào dẫn điện tốt?', 'Dây đồng', 'Thước nhựa', 'Tờ giấy', 'Cục tẩy'],
    ['Cá thở bằng gì?', 'Mang', 'Phổi', 'Vây', 'Vảy'],
    ['Cầu vồng có mấy màu?', '7 màu', '5 màu', '6 màu', '3 màu']
  ]],
  ls:[[], [
    ['Thủ đô của Việt Nam là?', 'Hà Nội', 'TP. Hồ Chí Minh', 'Huế', 'Đà Nẵng'],
    ['Lá cờ Việt Nam có màu gì?', 'Nền đỏ, sao vàng', 'Nền xanh, sao trắng', 'Nền vàng, sao đỏ', 'Nền trắng, sao xanh'],
    ['Ngày Quốc khánh Việt Nam là?', '2 tháng 9', '1 tháng 5', '1 tháng 6', '20 tháng 11'],
    ['Việt Nam ở châu lục nào?', 'Châu Á', 'Châu Âu', 'Châu Phi', 'Châu Mỹ'],
    ['Nhà nước đầu tiên của nước ta là?', 'Văn Lang', 'Đại Việt', 'Đại Cồ Việt', 'Đại Nam'],
    ['Lãnh thổ Việt Nam có hình giống chữ gì?', 'Chữ S', 'Chữ C', 'Chữ L', 'Chữ U']
  ], [
    ['Chiến thắng Bạch Đằng năm 938 do ai lãnh đạo?', 'Ngô Quyền', 'Lê Lợi', 'Quang Trung', 'Lý Thường Kiệt'],
    ['Ai đánh tan quân Thanh năm 1789?', 'Quang Trung', 'Ngô Quyền', 'Lê Lợi', 'Trần Hưng Đạo'],
    ['Đỉnh núi cao nhất Việt Nam là?', 'Phan Xi Păng', 'Bà Đen', 'Bạch Mã', 'Lang Biang'],
    ['Đồng bằng lớn nhất Việt Nam là?', 'Đồng bằng sông Cửu Long', 'Đồng bằng sông Hồng', 'Đồng bằng Thanh Hoá', 'Đồng bằng Quảng Nam'],
    ['Kinh đô của triều Nguyễn ở đâu?', 'Huế', 'Hoa Lư', 'Cổ Loa', 'Tây Đô'],
    ['Bác Hồ đọc Tuyên ngôn Độc lập ở đâu?', 'Quảng trường Ba Đình', 'Bến Nhà Rồng', 'Hồ Gươm', 'Pác Bó']
  ]],
  ta:[[], [
    ['"Apple" nghĩa là gì?', 'Quả táo', 'Quả cam', 'Quả chuối', 'Quả nho'],
    ['"Cat" là con gì?', 'Con mèo', 'Con chó', 'Con cá', 'Con chim'],
    ['Màu đỏ trong tiếng Anh là?', 'Red', 'Blue', 'Green', 'Yellow'],
    ['"Hello" nghĩa là gì?', 'Xin chào', 'Tạm biệt', 'Cảm ơn', 'Xin lỗi'],
    ['Số 3 trong tiếng Anh là?', 'Three', 'Two', 'Five', 'Ten'],
    ['"Book" nghĩa là gì?', 'Quyển sách', 'Cái bút', 'Cái bàn', 'Cái cặp']
  ], [
    ['Chọn từ đúng: "She ___ a student."', 'is', 'are', 'am', 'be'],
    ['Số nhiều của "child" là?', 'children', 'childs', 'childes', 'childen'],
    ['"Thứ Hai" trong tiếng Anh là?', 'Monday', 'Sunday', 'Friday', 'Tuesday'],
    ['"What\'s your name?" nghĩa là?', 'Bạn tên là gì?', 'Bạn bao nhiêu tuổi?', 'Bạn ở đâu?', 'Bạn khoẻ không?'],
    ['Từ trái nghĩa với "big" là?', 'small', 'tall', 'long', 'fast'],
    ['Quá khứ của "go" là?', 'went', 'goed', 'goes', 'going'],
    ['"Kitchen" là phòng nào?', 'Nhà bếp', 'Phòng ngủ', 'Phòng khách', 'Nhà tắm']
  ]]
};
