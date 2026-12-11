// ================= v86k · DỮ LIỆU HANG ĐỘNG THÁM HIỂM (lõi 6 — chỉ dữ liệu, không logic) =================
// 21 tầng hang chill: không quái vật, không thua cuộc, cứ 5 tầng đổi 1 chủ đề.
// Cấu trúc: V86K = { tang:[{so, ten, chu_de, quang:{id:tỉ lệ}, da_quy:[...], cau_do:{loai, do_kho, goi_y}}] }.
// Bảng V86_VAT bổ sung toàn bộ quặng và đá quý dùng trong hang (đủ tên + emoji).
'use strict';

var V86_VAT = Object.assign((typeof V86_VAT === 'object' && V86_VAT) || {}, {
  'da':                 {id:'da',                 ten:'Đá cuội',            ic:'🪨', ngan:'suutam', gia:2,  mota:'Viên đá nhẵn nhặt trong hang đá vôi hoặc ven suối.'},
  'than-da':            {id:'than-da',            ten:'Than đá',            ic:'⬛', ngan:'suutam', gia:3,  mota:'Nhiên liệu nung lò luyện quặng và nướng bánh.'},
  'thuy-tinh':          {id:'thuy-tinh',          ten:'Thủy tinh trong',    ic:'🫧', ngan:'suutam', gia:8,  mota:'Tấm kính trong suốt luyện từ cát thạch anh suối ngầm.'},
  'da-nui-lua':         {id:'da-nui-lua',         ten:'Đá núi lửa nguội',   ic:'🌋', ngan:'suutam', gia:13, mota:'Đá bazan giữ nhiệt cực tốt từ tầng sâu nhất của hang.'},
  'tinh-the-sang':      {id:'tinh-the-sang',      ten:'Tinh thể phát sáng', ic:'✨', ngan:'suutam', gia:21, mota:'Mảnh tinh thể tự tỏa ánh sáng dịu mắt trong bóng tối.'},
  'quang-dong':         {id:'quang-dong',         ten:'Quặng đồng',         ic:'🟠', ngan:'suutam', gia:5,  mota:'Quặng đồng thô ánh cam khai thác ở các tầng hang nông.'},
  'quang-sat':          {id:'quang-sat',          ten:'Quặng sắt',          ic:'⚙️', ngan:'suutam', gia:8,  mota:'Quặng sắt bền chắc tìm thấy từ tầng suối ngầm trở xuống.'},
  'quang-vang':         {id:'quang-vang',         ten:'Quặng vàng',         ic:'🟡', ngan:'suutam', gia:13, mota:'Quặng vàng lấp lánh ẩn trong các mạch quặng sâu.'},
  'da-quy-thach-anh':   {id:'da-quy-thach-anh',   ten:'Thạch anh hồng',     ic:'🩷', ngan:'suutam', gia:13, mota:'Tinh thể thạch anh màu hồng phớt dịu dàng.'},
  'da-quy-ngoc-bich':   {id:'da-quy-ngoc-bich',   ten:'Ngọc bích',          ic:'💚', ngan:'suutam', gia:21, mota:'Viên ngọc xanh mát như làn nước suối ngầm.'},
  'da-quy-ho-phach':    {id:'da-quy-ho-phach',    ten:'Hổ phách',           ic:'🧡', ngan:'suutam', gia:21, mota:'Hổ phách vàng mật ấm áp lưu giữ dấu vết cổ xưa.'},
  'da-quy-lam-ngoc':    {id:'da-quy-lam-ngoc',    ten:'Lam ngọc',           ic:'💙', ngan:'suutam', gia:34, mota:'Viên đá xanh biếc mang hơi mát thanh khiết.'},
  'da-quy-hong-ngoc':   {id:'da-quy-hong-ngoc',   ten:'Hồng ngọc',          ic:'❤️', ngan:'suutam', gia:55, mota:'Viên ngọc đỏ rực kết tinh gần mạch nhiệt sâu.'},
  'da-quy-kim-cuong':   {id:'da-quy-kim-cuong',   ten:'Kim cương đảo',      ic:'💎', ngan:'suutam', gia:89, mota:'Viên đá quý trong vắt hiếm có ở tầng sâu nhất.'}
});

const V86K = {
  quy_tac: {quai:false, thua:false},
  chu_de: {
    'hang-da-voi':        {ten:'Hang đá vôi',        ic:'🪨', tu:1,  den:5,  mau:'#d6cbb8'},
    'suoi-ngam':          {ten:'Suối ngầm',          ic:'💧', tu:6,  den:10, mau:'#7bbbd6'},
    'tinh-the':           {ten:'Tinh thể',           ic:'✨', tu:11, den:15, mau:'#c99be8'},
    'mach-quang':         {ten:'Mạch quặng',         ic:'⛏️', tu:16, den:20, mau:'#e0a653'},
    'long-nui-lua-nguoi': {ten:'Lòng núi lửa nguội', ic:'🌋', tu:21, den:21, mau:'#d97757'}
  },
  tang: [
    // Tầng 1–5: Hang đá vôi
    {
      so: 1,
      ten: 'Cửa hang gió mát',
      chu_de: 'hang-da-voi',
      quang: {'da':0.65, 'than-da':0.25, 'quang-dong':0.10},
      da_quy: ['da-quy-thach-anh'],
      cau_do: {loai:'tim-mau', do_kho:1, goi_y:'Gom các viên đá vôi cùng màu sáng vào chung một khay.'}
    },
    {
      so: 2,
      ten: 'Vòm nhũ đá trắng',
      chu_de: 'hang-da-voi',
      quang: {'da':0.60, 'than-da':0.25, 'quang-dong':0.15},
      da_quy: ['da-quy-thach-anh'],
      cau_do: {loai:'xep-hinh', do_kho:1, goi_y:'Xoay các mảnh nhũ đá để nối liền đường cầu qua khe.'}
    },
    {
      so: 3,
      ten: 'Ngách đá rêu xanh',
      chu_de: 'hang-da-voi',
      quang: {'da':0.55, 'than-da':0.25, 'quang-dong':0.20},
      da_quy: ['da-quy-thach-anh', 'da-quy-ngoc-bich'],
      cau_do: {loai:'rubik-2x2', do_kho:1, goi_y:'Đưa bốn ô màu kem về cùng một mặt để mở cửa thạch nhũ.'}
    },
    {
      so: 4,
      ten: 'Hành lang tiếng vang',
      chu_de: 'hang-da-voi',
      quang: {'da':0.50, 'than-da':0.25, 'quang-dong':0.25},
      da_quy: ['da-quy-thach-anh', 'da-quy-ho-phach'],
      cau_do: {loai:'tim-mau', do_kho:1, goi_y:'Gõ theo cặp đá phát tiếng vang đồng điệu theo màu sắc.'}
    },
    {
      so: 5,
      ten: 'Sảnh cột đá cổ',
      chu_de: 'hang-da-voi',
      quang: {'da':0.45, 'than-da':0.25, 'quang-dong':0.30},
      da_quy: ['da-quy-thach-anh', 'da-quy-ngoc-bich', 'da-quy-ho-phach'],
      cau_do: {loai:'rubik-2x2', do_kho:2, goi_y:'Hoàn thiện hai mặt liền kề trên khối 2×2 để mở lối xuống suối ngầm.'}
    },

    // Tầng 6–10: Suối ngầm
    {
      so: 6,
      ten: 'Bờ cuội nước trong',
      chu_de: 'suoi-ngam',
      quang: {'da':0.45, 'than-da':0.20, 'quang-dong':0.20, 'quang-sat':0.15},
      da_quy: ['da-quy-ngoc-bich'],
      cau_do: {loai:'tim-mau', do_kho:2, goi_y:'Chọn các viên sỏi xanh ngọc phản chiếu dưới mặt nước suối.'}
    },
    {
      so: 7,
      ten: 'Thác nhỏ róc rách',
      chu_de: 'suoi-ngam',
      quang: {'da':0.40, 'than-da':0.20, 'quang-dong':0.15, 'quang-sat':0.20, 'thuy-tinh':0.05},
      da_quy: ['da-quy-ngoc-bich', 'da-quy-lam-ngoc'],
      cau_do: {loai:'xep-hinh', do_kho:2, goi_y:'Xếp các phiến đá phẳng nối dòng chảy về hồ chứa.'}
    },
    {
      so: 8,
      ten: 'Hồ ngầm lấp lánh',
      chu_de: 'suoi-ngam',
      quang: {'da':0.35, 'than-da':0.20, 'quang-dong':0.15, 'quang-sat':0.22, 'thuy-tinh':0.08},
      da_quy: ['da-quy-ngoc-bich', 'da-quy-lam-ngoc'],
      cau_do: {loai:'rubik-2x2', do_kho:2, goi_y:'Xoay khối nhỏ 2×2 sao cho mặt xanh lam hướng lên trên.'}
    },
    {
      so: 9,
      ten: 'Bãi cát thạch anh',
      chu_de: 'suoi-ngam',
      quang: {'da':0.30, 'than-da':0.20, 'quang-dong':0.15, 'quang-sat':0.25, 'thuy-tinh':0.10},
      da_quy: ['da-quy-lam-ngoc', 'da-quy-thach-anh'],
      cau_do: {loai:'rubik-3x3-1mat', do_kho:3, goi_y:'Tạo chữ thập trắng trên mặt 3×3 trước rồi đưa 4 góc vào đúng vị trí.'}
    },
    {
      so: 10,
      ten: 'Động thủy tinh xanh',
      chu_de: 'suoi-ngam',
      quang: {'da':0.28, 'than-da':0.17, 'quang-dong':0.15, 'quang-sat':0.28, 'thuy-tinh':0.12},
      da_quy: ['da-quy-ngoc-bich', 'da-quy-lam-ngoc', 'da-quy-ho-phach'],
      cau_do: {loai:'xep-hinh', do_kho:3, goi_y:'Ghép khung kính hình chữ nhật theo tỉ lệ cân đối để qua tầng tinh thể.'}
    },

    // Tầng 11–15: Tinh thể
    {
      so: 11,
      ten: 'Vườn thạch anh tím',
      chu_de: 'tinh-the',
      quang: {'da':0.30, 'than-da':0.15, 'quang-sat':0.30, 'tinh-the-sang':0.25},
      da_quy: ['da-quy-thach-anh', 'da-quy-lam-ngoc'],
      cau_do: {loai:'tim-mau', do_kho:3, goi_y:'Nối các cụm tinh thể theo sắc độ từ nhạt tới đậm.'}
    },
    {
      so: 12,
      ten: 'Hang pha lê ngân vang',
      chu_de: 'tinh-the',
      quang: {'da':0.25, 'than-da':0.15, 'quang-sat':0.30, 'tinh-the-sang':0.30},
      da_quy: ['da-quy-thach-anh', 'da-quy-ngoc-bich', 'da-quy-lam-ngoc'],
      cau_do: {loai:'rubik-3x3-1mat', do_kho:3, goi_y:'Hoàn thành một mặt tím lấp lánh trên khối Rubik 3×3.'}
    },
    {
      so: 13,
      ten: 'Cầu ánh sáng dịu',
      chu_de: 'tinh-the',
      quang: {'da':0.25, 'than-da':0.15, 'quang-sat':0.25, 'tinh-the-sang':0.25, 'quang-vang':0.10},
      da_quy: ['da-quy-lam-ngoc', 'da-quy-ho-phach'],
      cau_do: {loai:'xep-hinh', do_kho:3, goi_y:'Xoay các lăng kính để chùm sáng chiếu trúng cổng đá.'}
    },
    {
      so: 14,
      ten: 'Đỉnh tháp tinh thể',
      chu_de: 'tinh-the',
      quang: {'da':0.20, 'than-da':0.15, 'quang-sat':0.25, 'tinh-the-sang':0.25, 'quang-vang':0.15},
      da_quy: ['da-quy-lam-ngoc', 'da-quy-hong-ngoc'],
      cau_do: {loai:'rubik-2x2', do_kho:4, goi_y:'Giải hoàn chỉnh các mặt đối diện trên khối 2×2.'}
    },
    {
      so: 15,
      ten: 'Đại sảnh ngũ sắc',
      chu_de: 'tinh-the',
      quang: {'da':0.18, 'than-da':0.14, 'quang-sat':0.25, 'tinh-the-sang':0.25, 'quang-vang':0.18},
      da_quy: ['da-quy-thach-anh', 'da-quy-ngoc-bich', 'da-quy-lam-ngoc', 'da-quy-hong-ngoc'],
      cau_do: {loai:'rubik-3x3-1mat', do_kho:4, goi_y:'Giữ tâm cố định rồi ghép 4 cạnh và 4 góc cùng màu ngọc.'}
    },

    // Tầng 16–20: Mạch quặng
    {
      so: 16,
      ten: 'Đường ray cũ phủ rêu',
      chu_de: 'mach-quang',
      quang: {'da':0.20, 'than-da':0.15, 'quang-dong':0.15, 'quang-sat':0.25, 'quang-vang':0.25},
      da_quy: ['da-quy-ho-phach', 'da-quy-lam-ngoc'],
      cau_do: {loai:'xep-hinh', do_kho:4, goi_y:'Sắp lại các thanh ray uốn cong để xe goòng trượt thông suốt.'}
    },
    {
      so: 17,
      ten: 'Vỉa sắt bạc lấp lánh',
      chu_de: 'mach-quang',
      quang: {'da':0.18, 'than-da':0.15, 'quang-sat':0.30, 'quang-vang':0.27, 'tinh-the-sang':0.10},
      da_quy: ['da-quy-ho-phach', 'da-quy-hong-ngoc'],
      cau_do: {loai:'tim-mau', do_kho:4, goi_y:'Phân loại đúng ba nhóm quặng đồng, sắt, vàng theo ánh kim.'}
    },
    {
      so: 18,
      ten: 'Khoang vàng ấm áp',
      chu_de: 'mach-quang',
      quang: {'da':0.15, 'than-da':0.15, 'quang-sat':0.25, 'quang-vang':0.35, 'tinh-the-sang':0.10},
      da_quy: ['da-quy-ho-phach', 'da-quy-hong-ngoc', 'da-quy-lam-ngoc'],
      cau_do: {loai:'rubik-3x3-1mat', do_kho:4, goi_y:'Xoay nhẹ hai tầng đầu để hoàn thành mặt vàng ròng.'}
    },
    {
      so: 19,
      ten: 'Mạch ngọc cổ đại',
      chu_de: 'mach-quang',
      quang: {'da':0.14, 'than-da':0.14, 'quang-sat':0.22, 'quang-vang':0.38, 'tinh-the-sang':0.12},
      da_quy: ['da-quy-hong-ngoc', 'da-quy-kim-cuong'],
      cau_do: {loai:'rubik-2x2', do_kho:5, goi_y:'Xoay trọn vẹn khối Rubik 2×2 theo công thức hoán góc quen thuộc.'}
    },
    {
      so: 20,
      ten: 'Cửa đá bazan sâu',
      chu_de: 'mach-quang',
      quang: {'da':0.12, 'than-da':0.13, 'quang-sat':0.20, 'quang-vang':0.40, 'tinh-the-sang':0.15},
      da_quy: ['da-quy-hong-ngoc', 'da-quy-lam-ngoc', 'da-quy-kim-cuong'],
      cau_do: {loai:'xep-hinh', do_kho:5, goi_y:'Ghép biểu tượng mặt trời bazan để mở cánh cửa xuống tầng cuối.'}
    },

    // Tầng 21: Lòng núi lửa nguội
    {
      so: 21,
      ten: 'Trái tim núi lửa ngủ yên',
      chu_de: 'long-nui-lua-nguoi',
      quang: {'da-nui-lua':0.26, 'than-da':0.12, 'quang-sat':0.16, 'quang-vang':0.34, 'tinh-the-sang':0.12},
      da_quy: ['da-quy-hong-ngoc', 'da-quy-kim-cuong', 'da-quy-lam-ngoc'],
      cau_do: {loai:'rubik-3x3-1mat', do_kho:5, goi_y:'Xếp trọn mặt hồng ngọc trên khối 3×3 để đánh thức ánh sáng ấm áp giữa lòng núi.'}
    }
  ]
};
