// ================= v86c · DỮ LIỆU CHẾ TẠO (lõi 5 — chỉ dữ liệu, không logic) =================
// Công thức chế tạo trên đảo Rubik: {id, ten, ic, can:{id:sl}, ra:{id:sl}, mo, tac}.
// Số lượng theo dãy φ (1, 2, 3, 5, 8, 13…). Nguyên liệu dùng gỗ, đá, quặng, đá quý + nông sản v85.
// Bảng V86_VAT bổ sung các vật phẩm mới chưa có trong V85B.do (đủ tên + emoji).
'use strict';

var V86_VAT = Object.assign((typeof V86_VAT === 'object' && V86_VAT) || {}, {
  // Nguyên liệu thô & khoáng sản nền
  'go':                 {id:'go',                 ten:'Gỗ thông',              ic:'🪵', ngan:'suutam', gia:2,  mota:'Khúc gỗ chắc từ cành rụng và vườn cây quanh đảo.'},
  'da':                 {id:'da',                 ten:'Đá cuội',               ic:'🪨', ngan:'suutam', gia:2,  mota:'Viên đá nhẵn nhặt trong hang đá vôi hoặc ven suối.'},
  'than-da':            {id:'than-da',            ten:'Than đá',               ic:'⬛', ngan:'suutam', gia:3,  mota:'Nhiên liệu nung lò luyện quặng và nướng bánh.'},
  'soi-day':            {id:'soi-day',            ten:'Sợi dây thực vật',      ic:'🪢', ngan:'suutam', gia:3,  mota:'Dây bện dẻo dai dùng buộc thang dây và đồ mộc.'},
  'thuy-tinh':          {id:'thuy-tinh',          ten:'Thủy tinh trong',       ic:'🫧', ngan:'suutam', gia:8,  mota:'Tấm kính trong suốt luyện từ cát thạch anh suối ngầm.'},
  'da-nui-lua':         {id:'da-nui-lua',         ten:'Đá núi lửa nguội',      ic:'🌋', ngan:'suutam', gia:13, mota:'Đá bazan giữ nhiệt cực tốt từ tầng sâu nhất của hang.'},
  'tinh-the-sang':      {id:'tinh-the-sang',      ten:'Tinh thể phát sáng',    ic:'✨', ngan:'suutam', gia:21, mota:'Mảnh tinh thể tự tỏa ánh sáng dịu mắt trong bóng tối.'},

  // Quặng & thỏi kim loại
  'quang-dong':         {id:'quang-dong',         ten:'Quặng đồng',            ic:'🟠', ngan:'suutam', gia:5,  mota:'Quặng đồng thô ánh cam khai thác ở các tầng hang nông.'},
  'quang-sat':          {id:'quang-sat',          ten:'Quặng sắt',             ic:'⚙️', ngan:'suutam', gia:8,  mota:'Quặng sắt bền chắc tìm thấy từ tầng suối ngầm trở xuống.'},
  'quang-vang':         {id:'quang-vang',         ten:'Quặng vàng',            ic:'🟡', ngan:'suutam', gia:13, mota:'Quặng vàng lấp lánh ẩn trong các mạch quặng sâu.'},
  'thoi-dong':          {id:'thoi-dong',          ten:'Thỏi đồng',             ic:'🟧', ngan:'suutam', gia:13, mota:'Thỏi đồng đã tinh luyện, dễ uốn cho đồ nông trại.'},
  'thoi-sat':           {id:'thoi-sat',           ten:'Thỏi sắt',              ic:'⬜', ngan:'suutam', gia:21, mota:'Thỏi sắt rèn cứng cáp dùng chế tạo máy và lò nướng.'},
  'thoi-vang':          {id:'thoi-vang',          ten:'Thỏi vàng',             ic:'🟨', ngan:'suutam', gia:34, mota:'Thỏi vàng ròng dùng chế tạo thiết bị tự động cao cấp.'},

  // Đá quý hang động
  'da-quy-thach-anh':   {id:'da-quy-thach-anh',   ten:'Thạch anh hồng',        ic:'🩷', ngan:'suutam', gia:13, mota:'Tinh thể thạch anh màu hồng phớt dịu dàng.'},
  'da-quy-ngoc-bich':   {id:'da-quy-ngoc-bich',   ten:'Ngọc bích',             ic:'💚', ngan:'suutam', gia:21, mota:'Viên ngọc xanh mát như làn nước suối ngầm.'},
  'da-quy-ho-phach':    {id:'da-quy-ho-phach',    ten:'Hổ phách',              ic:'🧡', ngan:'suutam', gia:21, mota:'Hổ phách vàng mật ấm áp lưu giữ dấu vết cổ xưa.'},
  'da-quy-lam-ngoc':    {id:'da-quy-lam-ngoc',    ten:'Lam ngọc',              ic:'💙', ngan:'suutam', gia:34, mota:'Viên đá xanh biếc mang hơi mát thanh khiết.'},
  'da-quy-hong-ngoc':   {id:'da-quy-hong-ngoc',   ten:'Hồng ngọc',             ic:'❤️', ngan:'suutam', gia:55, mota:'Viên ngọc đỏ rực kết tinh gần mạch nhiệt sâu.'},
  'da-quy-kim-cuong':   {id:'da-quy-kim-cuong',   ten:'Kim cương đảo',         ic:'💎', ngan:'suutam', gia:89, mota:'Viên đá quý trong vắt hiếm có ở tầng sâu nhất.'},

  // Vật phẩm chế tạo (nông trại, nhà cửa, thám hiểm, thành phẩm)
  'bu-nhin':            {id:'bu-nhin',            ten:'Bù nhìn giữ vườn',      ic:'🧑‍🌾', ngan:'trong',  gia:21, mota:'Đặt ở khu ruộng giúp bảo vệ 3×3 ô cây trồng khỏi chim phá.'},
  'binh-tuoi-tu-dong-1':{id:'binh-tuoi-tu-dong-1',ten:'Bình tưới tự động I',   ic:'🚿', ngan:'trong',  gia:34, mota:'Tự tưới nước mỗi sáng cho 4 ô đất xung quanh (hình dấu +).'},
  'binh-tuoi-tu-dong-2':{id:'binh-tuoi-tu-dong-2',ten:'Bình tưới tự động II',  ic:'💦', ngan:'trong',  gia:89, mota:'Tự tưới nước mỗi sáng cho 8 ô đất xung quanh (khung 3×3).'},
  'binh-tuoi-tu-dong-3':{id:'binh-tuoi-tu-dong-3',ten:'Bình tưới tự động III', ic:'🌊', ngan:'trong',  gia:233,mota:'Tự tưới nước mỗi sáng cho 24 ô đất xung quanh (khung 5×5).'},
  'may-lam-mut':        {id:'may-lam-mut',        ten:'Máy làm mứt',           ic:'🏺', ngan:'trong',  gia:68, mota:'Ủ trái cây tươi thành hũ mứt thơm ngon tăng giá bán ×1,618.'},
  'thung-ong':          {id:'thung-ong',          ten:'Thùng ong gỗ',          ic:'🍯', ngan:'nuoi',   gia:55, mota:'Thu mật ong định kỳ mỗi 2 ngày khi đặt gần luống hoa.'},
  'hop-giu-tuoi':       {id:'hop-giu-tuoi',       ten:'Hộp giữ tươi',          ic:'🧊', ngan:'nau',    gia:68, mota:'Giữ rau quả, cá tươi và món ăn luôn thơm ngon trong bếp.'},
  'lo-banh':            {id:'lo-banh',            ten:'Lò bánh gạch đá',       ic:'🔥', ngan:'nau',    gia:89, mota:'Lò nướng giữ nhiệt đều giúp nướng bánh mì, bánh ngọt nhanh hơn.'},
  'den-long':           {id:'den-long',           ten:'Đèn lồng tre giấy',     ic:'🏮', ngan:'suutam', gia:21, mota:'Tỏa ánh sáng vàng ấm áp quanh vườn và lối đi buổi tối.'},
  'ghe-go':             {id:'ghe-go',             ten:'Ghế gỗ thư giãn',       ic:'🪑', ngan:'suutam', gia:13, mota:'Ghế mộc êm ái đặt ở sân hoặc trong nhà để ngồi nghỉ hồi sức.'},
  'den-hang-dong':      {id:'den-hang-dong',      ten:'Đèn tinh thể hang động',ic:'🔦', ngan:'suutam', gia:42, mota:'Soi sáng khoảng rộng khi khám phá các tầng hang tối.'},
  'thang-day':          {id:'thang-day',          ten:'Thang dây thám hiểm',   ic:'🪜', ngan:'suutam', gia:26, mota:'Xuống nhanh tầng hang tiếp theo sau khi hoàn thành câu đố.'},
  'may-ep-dau-hat':     {id:'may-ep-dau-hat',     ten:'Máy ép tinh dầu hoa',   ic:'⚗️', ngan:'trong',  gia:89, mota:'Chiết xuất tinh dầu thơm từ hoa hồng và hoa hướng dương.'},
  'ban-go-tron':        {id:'ban-go-tron',        ten:'Bàn gỗ tròn sân vườn',  ic:'🪵', ngan:'suutam', gia:26, mota:'Chiếc bàn gỗ nhỏ gọn để bày trà bánh và sách vở ngoài sân.'},
  'chuong-gio-thach-anh':{id:'chuong-gio-thach-anh',ten:'Chuông gió thạch anh',ic:'🎐', ngan:'suutam', gia:42, mota:'Treo hiên nhà phát âm thanh dịu nhẹ, giúp thư giãn nhanh hơn.'},
  'thung-u-phan':       {id:'thung-u-phan',       ten:'Thùng ủ phân hữu cơ',   ic:'🪴', ngan:'trong',  gia:34, mota:'Tận dụng nông sản tạo phân bón giàu dinh dưỡng cho đất.'},
  'phan-bon-huu-co':    {id:'phan-bon-huu-co',    ten:'Phân bón hữu cơ',       ic:'🌱', ngan:'trong',  gia:8,  mota:'Rắc vào luống đất giúp cây nhanh lớn và tăng chất lượng.'},
  'mut-trai-cay':       {id:'mut-trai-cay',       ten:'Mứt trái cây mật ong',  ic:'🍓', ngan:'nau',    gia:42, an:34, mota:'Mứt dâu cam quyện mật ong ngọt dịu, ăn hồi 34 sức.'},
  'banh-mi-nong':       {id:'banh-mi-nong',       ten:'Bánh mì nướng mật ong', ic:'🥖', ngan:'nau',    gia:47, an:42, mota:'Bánh mì nóng giòn thơm sữa bơ mật ong, ăn hồi 42 sức.'},
  'hang-rao-da':        {id:'hang-rao-da',        ten:'Hàng rào đá cuội',      ic:'🧱', ngan:'suutam', gia:5,  mota:'Đoạn hàng rào đá gọn đẹp phân chia luống vườn và lối đi.'},
  'vong-tay-ho-phach':  {id:'vong-tay-ho-phach',  ten:'Vòng tay hổ phách',     ic:'📿', ngan:'suutam', gia:68, mota:'Trang sức thủ công ấm áp tăng may mắn khi tìm đá quý.'},
  'la-ban-hang':        {id:'la-ban-hang',        ten:'La bàn dò mạch quặng',  ic:'🧭', ngan:'suutam', gia:89, mota:'Kim ngọc chỉ hướng mạch quặng quý và nút câu đố trong hang.'}
});

const V86C_CT = [
  {
    id: 'luyen-thoi-dong',
    ten: 'Luyện thỏi đồng',
    ic: '🟧',
    can: {'quang-dong':5, 'than-da':1},
    ra:  {'thoi-dong':1},
    mo:  'Mở sẵn từ ngày 1 (Kỹ năng Chế tạo bậc 1)',
    tac: 'Nung chảy quặng đồng thành thỏi để chế tạo dụng cụ và máy nông trại.'
  },
  {
    id: 'luyen-thoi-sat',
    ten: 'Luyện thỏi sắt',
    ic: '⬜',
    can: {'quang-sat':5, 'than-da':2},
    ra:  {'thoi-sat':1},
    mo:  'Kỹ năng Chế tạo bậc 2 hoặc tới hang tầng 6',
    tac: 'Tinh luyện quặng sắt thành thỏi sắt bền chắc.'
  },
  {
    id: 'luyen-thoi-vang',
    ten: 'Luyện thỏi vàng',
    ic: '🟨',
    can: {'quang-vang':5, 'than-da':3},
    ra:  {'thoi-vang':1},
    mo:  'Kỹ năng Chế tạo bậc 4 hoặc tới hang tầng 16',
    tac: 'Luyện quặng vàng thành thỏi vàng quý cho thiết bị bậc cao.'
  },
  {
    id: 'bu-nhin',
    ten: 'Bù nhìn giữ vườn',
    ic: '🧑‍🌾',
    can: {'go':8, 'lua-sp':5, 'bi-ngo-sp':1},
    ra:  {'bu-nhin':1},
    mo:  'Ngày 3 hoặc Kỹ năng Trồng trọt bậc 1',
    tac: 'Đặt ở ruộng để bảo vệ vùng 3×3 ô cây trồng khỏi chim phá.'
  },
  {
    id: 'binh-tuoi-tu-dong-1',
    ten: 'Bình tưới tự động bậc 1',
    ic: '🚿',
    can: {'thoi-dong':2, 'da':5, 'go':3},
    ra:  {'binh-tuoi-tu-dong-1':1},
    mo:  'Ngày 5 hoặc Kỹ năng Trồng trọt bậc 2',
    tac: 'Tự động tưới mỗi sáng cho 4 ô đất xung quanh (hình dấu +).'
  },
  {
    id: 'binh-tuoi-tu-dong-2',
    ten: 'Bình tưới tự động bậc 2',
    ic: '💦',
    can: {'binh-tuoi-tu-dong-1':1, 'thoi-sat':3, 'da-quy-ngoc-bich':1},
    ra:  {'binh-tuoi-tu-dong-2':1},
    mo:  'Kỹ năng Trồng trọt bậc 3 hoặc 3 tim với bác thợ mộc',
    tac: 'Nâng cấp tưới tự động mỗi sáng cho 8 ô đất xung quanh (khung 3×3).'
  },
  {
    id: 'binh-tuoi-tu-dong-3',
    ten: 'Bình tưới tự động bậc 3',
    ic: '🌊',
    can: {'binh-tuoi-tu-dong-2':1, 'thoi-vang':3, 'da-quy-lam-ngoc':2},
    ra:  {'binh-tuoi-tu-dong-3':1},
    mo:  'Kỹ năng Trồng trọt bậc 5 hoặc tới hang tầng 15',
    tac: 'Tưới tự động mỗi sáng cho 24 ô đất xung quanh (khung 5×5).'
  },
  {
    id: 'may-lam-mut',
    ten: 'Máy làm mứt',
    ic: '🏺',
    can: {'go':13, 'thoi-dong':3, 'da':8, 'tao-sp':2},
    ra:  {'may-lam-mut':1},
    mo:  'Ngày 7 hoặc Kỹ năng Chế tạo bậc 2',
    tac: 'Ủ trái cây tươi từ vườn thành mứt ngọt tăng giá trị ×1,618.'
  },
  {
    id: 'thung-ong',
    ten: 'Thùng ong gỗ',
    ic: '🍯',
    can: {'go':13, 'thoi-sat':1, 'hoa-cuc-sp':3, 'hu-mat':1},
    ra:  {'thung-ong':1},
    mo:  'Kỹ năng Chăn nuôi bậc 2 hoặc 2 tim với cô làm vườn',
    tac: 'Đặt cạnh luống hoa để thu thêm hũ mật ong mỗi 2 ngày.'
  },
  {
    id: 'hop-giu-tuoi',
    ten: 'Hộp giữ tươi',
    ic: '🧊',
    can: {'go':8, 'thoi-sat':2, 'da-quy-lam-ngoc':1, 'thuy-tinh':3},
    ra:  {'hop-giu-tuoi':1},
    mo:  'Kỹ năng Chế tạo bậc 3 hoặc 3 tim với đầu bếp',
    tac: 'Bảo quản nông sản, cá câu và món ăn luôn tươi ngon tại bếp nhà.'
  },
  {
    id: 'lo-banh',
    ten: 'Lò bánh gạch đá',
    ic: '🔥',
    can: {'da':13, 'da-nui-lua':3, 'thoi-sat':2, 'than-da':5},
    ra:  {'lo-banh':1},
    mo:  'Kỹ năng Nấu ăn bậc 3 hoặc tới hang tầng 10',
    tac: 'Nướng bánh mì, khoai mật và bánh lễ hội thơm giòn nhanh gấp ×1,618.'
  },
  {
    id: 'den-long',
    ten: 'Đèn lồng tre giấy',
    ic: '🏮',
    can: {'go':5, 'hoa-sen-sp':1, 'tinh-the-sang':1, 'soi-day':2},
    ra:  {'den-long':1},
    mo:  'Mở sẵn từ ngày 2 hoặc 1 tim với bạn cùng lớp',
    tac: 'Chiếu sáng ấm áp cho lối đi sân vườn và bờ hồ vào buổi tối.'
  },
  {
    id: 'ghe-go',
    ten: 'Ghế gỗ thư giãn',
    ic: '🪑',
    can: {'go':8, 'soi-day':2},
    ra:  {'ghe-go':1},
    mo:  'Mở sẵn từ ngày 1 (Kỹ năng Chế tạo bậc 1)',
    tac: 'Đặt ở sân vườn hoặc trong nhà để ngồi nghỉ ngơi và hồi sức nhẹ.'
  },
  {
    id: 'den-hang-dong',
    ten: 'Đèn tinh thể hang động',
    ic: '🔦',
    can: {'thoi-dong':2, 'tinh-the-sang':2, 'da-quy-thach-anh':1},
    ra:  {'den-hang-dong':1},
    mo:  'Kỹ năng Khai khoáng bậc 1 hoặc tới hang tầng 3',
    tac: 'Mở rộng tầm nhìn êm mắt khi khám phá các tầng hang tối.'
  },
  {
    id: 'thang-day',
    ten: 'Thang dây thám hiểm',
    ic: '🪜',
    can: {'go':5, 'soi-day':8, 'thoi-dong':1},
    ra:  {'thang-day':1},
    mo:  'Kỹ năng Khai khoáng bậc 1 hoặc tới hang tầng 2',
    tac: 'Đặt ở cửa hang để đi xuống nhanh tầng tiếp theo sau khi giải đố.'
  },
  {
    id: 'may-ep-dau-hat',
    ten: 'Máy ép tinh dầu hoa',
    ic: '⚗️',
    can: {'thoi-sat':3, 'thuy-tinh':5, 'hoa-hong-sp':3, 'hoa-huong-duong-sp':3},
    ra:  {'may-ep-dau-hat':1},
    mo:  'Kỹ năng Chế tạo bậc 4 hoặc 4 tim với cô chủ tiệm hoa',
    tac: 'Chiết xuất tinh dầu thơm từ hoa tươi để bán giá cao hoặc làm quà.'
  },
  {
    id: 'ban-go-tron',
    ten: 'Bàn gỗ tròn sân vườn',
    ic: '🪵',
    can: {'go':13, 'thoi-dong':1},
    ra:  {'ban-go-tron':1},
    mo:  'Ngày 4 hoặc Kỹ năng Chế tạo bậc 1',
    tac: 'Đặt ngoài sân làm bàn trà, bày bánh hoặc góc đọc sách.'
  },
  {
    id: 'chuong-gio-thach-anh',
    ten: 'Chuông gió thạch anh',
    ic: '🎐',
    can: {'go':3, 'soi-day':3, 'da-quy-thach-anh':2, 'tinh-the-sang':1},
    ra:  {'chuong-gio-thach-anh':1},
    mo:  '2 tim với nhóm bạn nhạc hoặc tới hang tầng 11',
    tac: 'Treo hiên nhà phát âm thanh leng keng giúp nghỉ ngơi hồi sức nhanh hơn.'
  },
  {
    id: 'thung-u-phan',
    ten: 'Thùng ủ phân hữu cơ',
    ic: '🪴',
    can: {'go':8, 'da':3, 'ca-chua-sp':3, 'ngo-sp':2},
    ra:  {'thung-u-phan':1},
    mo:  'Ngày 6 hoặc Kỹ năng Trồng trọt bậc 2',
    tac: 'Chuyển nông sản thành phân bón hữu cơ nuôi đất màu mỡ.'
  },
  {
    id: 'phan-bon-huu-co',
    ten: 'Phân bón hữu cơ',
    ic: '🌱',
    can: {'lua-sp':3, 'cai-xanh-sp':2, 'da':1},
    ra:  {'phan-bon-huu-co':3},
    mo:  'Ngày 3 hoặc Kỹ năng Trồng trọt bậc 1',
    tac: 'Rắc lên luống đã cuốc giúp cây trồng phát triển khỏe và đều.'
  },
  {
    id: 'mut-trai-cay',
    ten: 'Mứt trái cây mật ong',
    ic: '🍓',
    can: {'dau-tay-sp':3, 'cam-sp':2, 'hu-mat':1, 'thuy-tinh':1},
    ra:  {'mut-trai-cay':2},
    mo:  'Chế tạo Máy làm mứt hoặc Kỹ năng Nấu ăn bậc 2',
    tac: 'Món ngọt giàu năng lượng: ăn hồi 34 sức hoặc bán giá $42.'
  },
  {
    id: 'banh-mi-nong',
    ten: 'Bánh mì nướng mật ong',
    ic: '🥖',
    can: {'lua-sp':5, 'trung-ga':2, 'sua-bo':1, 'hu-mat':1},
    ra:  {'banh-mi-nong':2},
    mo:  'Chế tạo Lò bánh gạch đá hoặc ngày 8',
    tac: 'Ổ bánh mì nóng giòn ăn hồi 42 sức hoặc làm quà tặng ấm lòng.'
  },
  {
    id: 'hang-rao-da',
    ten: 'Hàng rào đá cuội',
    ic: '🧱',
    can: {'da':8, 'go':2},
    ra:  {'hang-rao-da':5},
    mo:  'Mở sẵn từ ngày 2 (Kỹ năng Chế tạo bậc 1)',
    tac: 'Trang trí và viền gọn khu ruộng, vườn cây ăn quả và lối đi.'
  },
  {
    id: 'vong-tay-ho-phach',
    ten: 'Vòng tay hổ phách',
    ic: '📿',
    can: {'da-quy-ho-phach':1, 'thoi-vang':1, 'soi-day':2},
    ra:  {'vong-tay-ho-phach':1},
    mo:  'Kỹ năng Chế tạo bậc 5 hoặc tới hang tầng 18',
    tac: 'Mang theo giúp tăng cơ hội gặp đá quý trong hang và làm quà quý.'
  },
  {
    id: 'la-ban-hang',
    ten: 'La bàn dò mạch quặng',
    ic: '🧭',
    can: {'thoi-sat':2, 'da-quy-hong-ngoc':1, 'thuy-tinh':1},
    ra:  {'la-ban-hang':1},
    mo:  'Kỹ năng Khai khoáng bậc 4 hoặc tới hang tầng 16',
    tac: 'Chỉ hướng khối đá quý và trụ câu đố Rubik ẩn trong các tầng hang sâu.'
  }
];
