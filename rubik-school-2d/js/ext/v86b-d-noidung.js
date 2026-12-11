// ================= v86b · NỘI DUNG LÕI 3 "KẾT BẠN NPC" (dữ liệu) =================
// Chỉ chứa dữ liệu V86B_DL (không logic, không tự đăng ký FILES; Claude viết lõi sau).
// Cấu trúc mỗi NPC trong V86B_DL:
//   ten      : tên hiển thị tiếng Việt
//   vai      : vai trò trên đảo Rubik
//   sinh     : { mua: 'xuan'|'ha'|'thu'|'dong', ngay: 1..28 } (rải đều 4 mùa, không trùng V86L_LE, không trùng nhau)
//   thich    : 5 id vật phẩm có sẵn trong túi (V85B.do)
//   ghet     : 3 id vật phẩm có sẵn trong túi (V85B.do)
//   binh     : lời thoại mặc định khi nhận quà bình thường
//   loi      : { chao:[3], quaThich:[2], quaGhet:[2], sinhNhat:[1] }
//   canh     : 5 cảnh truyện ngắn (tim 1..5), mỗi cảnh <= 6 câu và có khu nơi diễn ra
'use strict';

const V86B_DL = {
  'co-ngoc': {
    ten: 'Cô Ngọc',
    vai: 'Giáo viên văn phòng',
    sinh: { mua: 'thu', ngay: 5 },
    thich: ['mon-vk-trasen', 'hoa-sen-sp', 'sach-van', 'hu-mat', 'mon-vk-chengo'],
    ghet: ['moi-giun', 'ot-sp', 'ca-tuoi'],
    binh: 'Cảm ơn em nhé, cô sẽ đặt món quà này thật gọn trên bàn văn phòng!',
    loi: {
      chao: [
        'Chào em! Hôm nay ở trường có điều gì mới kể cô nghe với nào.',
        'Cô vừa chấm xong sổ thi đua, em nhớ giữ nhịp học mà vẫn vui chơi điều độ nhé.',
        'Sáng nay gió sân trường mát quá, chúc em một ngày khám phá thật nhiều niềm vui!'
      ],
      quaThich: [
        'Ôi, đúng món cô thích nhất luôn! Cảm ơn tấm lòng chu đáo của em nhiều nhé.',
        'Món quà thơm dịu và ý nghĩa quá, tiếp thêm cho cô thật nhiều năng lượng làm việc!'
      ],
      quaGhet: [
        'Cô cảm ơn ý tốt của em, nhưng món này cô không dùng quen lắm em ạ.',
        'Ôi chao, món này hơi lạ với góc bàn giấy của cô rồi, lần sau em giữ lại dùng nhé!'
      ],
      sinhNhat: [
        'Cảm ơn em đã nhớ ngày sinh nhật của cô vào đúng mùa tựu trường! Cô vui lắm!'
      ]
    },
    canh: [
      {
        tim: 1,
        khu: 'office',
        tieuDe: 'Tấm thiệp nhỏ trong văn phòng',
        cau: [
          'Cô Ngọc đang sắp xếp lại từng chồng vở thi đua ngay ngắn trên bàn gỗ.',
          'Thấy em bước vào, cô mỉm cười rót cho em một cốc nước mát.',
          'Cô chỉ lên bảng ghim đầy giấy khen và những bức vẽ học sinh tự tay trang trí.',
          'Cô bảo mỗi nét chữ ngay ngắn đều là một bước tiến nhỏ đáng tự hào.'
        ]
      },
      {
        tim: 2,
        khu: 'attend',
        tieuDe: 'Tiếng trống chào cờ đầu tuần',
        cau: [
          'Dưới hàng cây sân chào cờ, cô Ngọc cùng em kiểm tra lại trống trường buổi sáng.',
          'Cô gõ thử ba nhịp giòn giã làm đàn chim sẻ trên mái ngói bay vù lên trời.',
          'Cô kể ngày xưa khi mới ra đảo dạy học, tiếng trống trường chính là thanh âm thân thuộc nhất.',
          'Từ hôm đó, mỗi lần nghe tiếng trống vang, em lại thấy sân trường ấm áp hơn hẳn.'
        ]
      },
      {
        tim: 3,
        khu: 'thu-vien',
        tieuDe: 'Trang sách ép cánh hoa khô',
        cau: [
          'Buổi trưa yên tĩnh, em bắt gặp cô Ngọc đang đọc sách ở góc cửa sổ thư viện.',
          'Cô mở ra một trang sổ cũ, bên trong có ép một cánh hoa sen hồng đã khô từ năm ngoái.',
          'Cô bảo đọc sách chậm rãi giúp lòng mình bình yên như ngồi nghe gió thổi.',
          'Hai cô trò ngồi lặng lẽ lật từng trang giấy thơm mùi nắng mới.'
        ]
      },
      {
        tim: 4,
        khu: 'lotus',
        tieuDe: 'Chiều bên đầm sen thơm ngát',
        cau: [
          'Tan trường, cô Ngọc rủ em dạo bước ra ghế đá cạnh đầm sen ngắm nắng chiều.',
          'Hương sen thoang thoảng theo gió làm cả buổi chiều bỗng dịu hẳn lại.',
          'Cô nhắc em rằng học giỏi rất quý, nhưng biết lắng nghe và tử tế với bạn bè còn quý hơn.',
          'Em gật đầu ghi nhớ, nhìn mặt hồ lấp lánh ánh vàng cuối ngày.'
        ]
      },
      {
        tim: 5,
        khu: 'hall',
        tieuDe: 'Chiếc huy hiệu kỷ niệm',
        cau: [
          'Trong hội trường lớn rực ánh đèn ấm, cô Ngọc gọi em lên hàng ghế đầu.',
          'Cô trao cho em một chiếc huy hiệu hình ngôi sao nhỏ tự tay cô gói bằng giấy màu.',
          'Cô nói em đã trở thành một người bạn nhỏ đáng tin cậy của cả trường Rubik.',
          'Dù mai này đảo có thêm nhiều học sinh mới, cô mong em vẫn luôn giữ nụ cười sáng như hôm nay.'
        ]
      }
    ]
  },

  'co-lan': {
    ten: 'Cô Lan',
    vai: 'Giáo viên lớp Rubik',
    sinh: { mua: 'xuan', ngay: 6 },
    thich: ['rubik-3x3', 'sach-toan', 'mon-vk-sinhtoxoai', 'cam-sp', 'hoa-cuc-sp'],
    ghet: ['moi-giun', 'ca-tuoi', 'bao-thuc-an'],
    binh: 'Cảm ơn em nhé, món quà nhỏ này dễ thương quá!',
    loi: {
      chao: [
        'Chào em! Hôm nay em đã thử giải một mặt Rubik nào chưa?',
        'Nhớ nhé, xoay Rubik cũng giống học Toán: bình tĩnh từng bước là ra kết quả!',
        'Lớp Rubik lúc nào cũng mở cửa đón em vào luyện tay đấy!'
      ],
      quaThich: [
        'Tuyệt vời quá! Đúng thứ cô đang cần cho giờ học tư duy luôn!',
        'Cảm ơn em nhé, món quà này làm cô hào hứng hơn cả khi hoàn thành tầng ba Rubik!'
      ],
      quaGhet: [
        'Ối, món này mang vào lớp Rubik thì hơi ngại với mấy bạn học sinh rồi em ơi!',
        'Cô cảm ơn nhé, nhưng em mang món này ra ngoài vườn hoặc bờ hồ sẽ hợp hơn đó.'
      ],
      sinhNhat: [
        'Sinh nhật đầu xuân được em tặng quà thế này, cả năm nay cô xoay Rubik chắc tay phải biết!'
      ]
    },
    canh: [
      {
        tim: 1,
        khu: 'rubik',
        tieuDe: 'Công thức đầu tiên trên bảng xanh',
        cau: [
          'Cô Lan đứng trên bục giảng lớp Rubik, tay cầm viên 3x3 sáng bóng sáu màu.',
          'Cô chậm rãi hướng dẫn em từng bước xoay mặt trắng sao cho không bị rối góc.',
          'Khi em xếp xong dấu cộng đầu tiên, cô vỗ tay khen ngợi làm em vui rạng rỡ.',
          'Cô bảo ai cũng bắt đầu từ những bước xoay chậm rãi như thế.'
        ]
      },
      {
        tim: 2,
        khu: 'rubikyard',
        tieuDe: 'Cuộc thi bấm giờ ngoài sân',
        cau: [
          'Sáng nắng nhẹ, cô Lan tổ chức buổi bấm giờ giao lưu ngay dưới khối Rubik khổng lồ.',
          'Cô dặn cả nhóm không cần so xem ai nhanh nhất, chỉ cần vượt qua chính mình hôm qua.',
          'Em tập trung xoay từng nhịp đều tay và phá được kỷ lục cũ của bản thân.',
          'Cô cười tươi ghi thành tích mới của em vào cuốn sổ nhỏ màu xanh.'
        ]
      },
      {
        tim: 3,
        khu: 'office',
        tieuDe: 'Cuốn sổ công thức viết tay',
        cau: [
          'Trong văn phòng trường, cô Lan cho em xem cuốn vở ghi chép đầy hình vẽ mũi tên xoay khối.',
          'Trang nào cũng được cô tô màu gọn gàng để các bạn nhỏ mới học dễ nhớ hơn.',
          'Cô kể mình mất cả một mùa đông để tìm ra cách giảng dễ hiểu nhất cho lớp.',
          'Em nhận ra phía sau mỗi giờ học vui vẻ là rất nhiều tâm huyết của cô.'
        ]
      },
      {
        tim: 4,
        khu: 'garden',
        tieuDe: 'Tìm quy luật trong vườn hoa',
        cau: [
          'Chiều mát, cô Lan dẫn em ra vườn hoa Đà Lạt để quan sát cách xếp cánh của các loài hoa.',
          'Cô chỉ cho em thấy từ bông cúc đến luống hoa đều có trật tự cân đối diệu kỳ.',
          'Cô bảo học tư duy không chỉ nằm trên trang giấy mà còn ẩn trong cả thiên nhiên quanh đảo.',
          'Hai cô trò vừa ngắm hoa vừa đếm xem có bao nhiêu sắc màu rực rỡ.'
        ]
      },
      {
        tim: 5,
        khu: 'hall',
        tieuDe: 'Viên Rubik kỷ niệm sáu sắc màu',
        cau: [
          'Trên sân khấu hội trường lớn, cô Lan trao cho em một viên Rubik gỗ khắc hình ngôi sao.',
          'Cô nói điều cô tự hào nhất không phải số giây giải nhanh, mà là sự kiên nhẫn của em.',
          'Mỗi khi gặp bài khó trong cuộc sống, em hãy nhớ cảm giác bình tĩnh xoay từng mặt một.',
          'Em nâng niu viên Rubik gỗ, hứa sẽ giúp đỡ các bạn mới tập chơi giống như cô đã dạy mình.'
        ]
      }
    ]
  },

  'thay-duc': {
    ten: 'Thầy Đức',
    vai: 'Giáo viên lớp Cờ vua',
    sinh: { mua: 'dong', ngay: 4 },
    thich: ['mon-vk-trasen', 'sach-toan', 'dau-phong-sp', 'mon-vk-khoainuong', 'vo'],
    ghet: ['moi-tom', 'ot-sp', 'sua-de'],
    binh: 'Thầy cảm ơn em nhé! Một món quà rất chu đáo.',
    loi: {
      chao: [
        'Chào em! Hôm nay em có muốn thử giải một thế cờ vua mới không?',
        'Trên bàn cờ 64 ô, mỗi quân cờ đều có giá trị riêng, đừng bao giờ vội bỏ cuộc nhé.',
        'Đứng vững như quân Xe, khéo léo như quân Mã — chúc em một ngày thật vui!'
      ],
      quaThich: [
        'Ồ, món này hợp ý thầy quá! Vừa nhâm nhi vừa ngắm thế cờ thì còn gì bằng.',
        'Cảm ơn em nhiều nhé! Món quà này đúng chuẩn phong thái câu lạc bộ cờ vua rồi.'
      ],
      quaGhet: [
        'Cảm ơn lòng tốt của em, nhưng thầy không quen dùng món này lắm em ạ.',
        'Ồ, thầy xin phép gửi lại em nhé, giữ bàn cờ sạch thơm vẫn hơn!'
      ],
      sinhNhat: [
        'Cảm ơn em đã tặng quà sinh nhật cho thầy! Thầy mời em một ván cờ giao hữu đầu mùa đông nhé!'
      ]
    },
    canh: [
      {
        tim: 1,
        khu: 'chess',
        tieuDe: 'Nước đi đầu tiên của quân Tốt',
        cau: [
          'Thầy Đức xếp ngay ngắn 32 quân cờ gỗ lên bàn cờ đá giữa lớp.',
          'Thầy nhẹ nhàng chỉ cho em thấy quân Tốt nhỏ bé nhưng biết tiến lên từng bước vững vàng.',
          'Em thử đi nước khai cuộc đầu tiên và được thầy khen vì biết bảo vệ đồng đội.',
          'Tiếng quân cờ gõ cạch xuống mặt bàn gỗ nghe thật êm tai.'
        ]
      },
      {
        tim: 2,
        khu: 'giantchess',
        tieuDe: 'Đứng giữa bàn cờ khổng lồ',
        cau: [
          'Thầy Đức hẹn em ra quảng trường cờ vua khổng lồ lúc nắng sáng vừa lên.',
          'Đứng cạnh tượng Vua Trắng cao lớn, thầy bảo nhìn từ xa sẽ thấy toàn cảnh thế trận rõ hơn.',
          'Thầy đố em tìm đường đi ngắn nhất cho quân Mã nhảy qua bốn góc sân.',
          'Khi em tìm ra đáp án, thầy cười khà khà vỗ vai khích lệ.'
        ]
      },
      {
        tim: 3,
        khu: 'thu-vien',
        tieuDe: 'Quyển sách thế cờ cổ',
        cau: [
          'Trong góc yên tĩnh của thư viện, thầy Đức lật mở một cuốn sách cờ dày cộp.',
          'Thầy chỉ cho em một thế cờ hòa ngoạn mục dù chỉ còn Vua và một quân Tốt.',
          'Thầy dặn lúc tưởng như sắp thua, bình tĩnh quan sát vẫn có thể tìm thấy lối mở.',
          'Em ghi chép cẩn thận thế cờ hay ấy vào cuốn vở nhỏ mang theo.'
        ]
      },
      {
        tim: 4,
        khu: 'pond',
        tieuDe: 'Ngẫm cờ bên hồ câu tĩnh lặng',
        cau: [
          'Chiều cuối tuần, em bắt gặp thầy Đức ngồi lặng lẽ trên nhà sàn gỗ bên hồ câu.',
          'Thầy bảo tiếng nước gợn sóng giúp đầu óc sáng suốt trước mỗi giải đấu lớn.',
          'Thầy trò cùng ngồi ngắm cá bơi và trò chuyện về ước mơ mở giải cờ cho cả đảo.',
          'Không cần bàn cờ trước mặt, buổi trò chuyện vẫn đầy những bài học thú vị.'
        ]
      },
      {
        tim: 5,
        khu: 'hall',
        tieuDe: 'Quân Mã gỗ chạm tay',
        cau: [
          'Sau buổi giao lưu ở hội trường, thầy Đức lấy từ túi áo ra một quân Mã gỗ nhỏ xíu.',
          'Thầy tự tay gọt giũa quân cờ này làm kỷ niệm cho học trò chăm chỉ nhất mùa giải.',
          'Thầy nói em đã biết chơi đẹp: thắng không kiêu, thua vẫn mỉm cười bắt tay bạn.',
          'Em cất quân Mã gỗ vào ngăn tủ quý nhất, xem như lời nhắc giữ lòng điềm tĩnh mỗi ngày.'
        ]
      }
    ]
  },

  'co-thu': {
    ten: 'Cô Thư',
    vai: 'Cô giáo Thư viện',
    sinh: { mua: 'dong', ngay: 17 },
    thich: ['sach-van', 'vo', 'hoa-hong-sp', 'mon-vk-khoainuong', 'tao-sp'],
    ghet: ['ca-tuoi', 'moi-giun', 'bao-thuc-an'],
    binh: 'Cô cảm ơn em nha, em chu đáo quá đi mất!',
    loi: {
      chao: [
        'Suỵt… chào em nhỏ! Thư viện hôm nay có nhiều truyện hay vừa về lắm đó.',
        'Em thích đọc truyện cổ tích Việt Nam hay sách khám phá thiên nhiên nào?',
        'Giữ sách phẳng phiu như giữ nụ cười của trang giấy nhé em!'
      ],
      quaThich: [
        'Ôi thích quá! Đọc sách mà có món này bên cạnh thì ấm áp hết chỗ nói luôn!',
        'Cảm ơn em thật nhiều! Cô sẽ nâng niu món quà này như một cuốn sách quý.'
      ],
      quaGhet: [
        'Ui cha, món này mang lại gần giá sách thì hơi dễ làm ướt giấy mất rồi em ơi.',
        'Cô cảm ơn tấm lòng của em nha, nhưng món này để ngoài sân sẽ hợp hơn đó!'
      ],
      sinhNhat: [
        'Trời đông se lạnh mà nhận được quà sinh nhật của em, thư viện ấm lên hẳn luôn!'
      ]
    },
    canh: [
      {
        tim: 1,
        khu: 'thu-vien',
        tieuDe: 'Góc đọc sách yên bình',
        cau: [
          'Lần đầu bước vào thư viện cùng cô Thư, em ngỡ ngàng trước những kệ sách cao ngát mùi giấy mới.',
          'Cô khẽ chỉ cho em chỗ ngồi cạnh cửa sổ có ánh nắng chiếu nghiêng rất dịu.',
          'Cô chọn cho em một tập truyện ngắn kể về các loài hoa trên đảo.',
          'Em đọc say sưa đến nỗi quên cả tiếng chuông giờ ra chơi.'
        ]
      },
      {
        tim: 2,
        khu: 'garden',
        tieuDe: 'Nhật ký tên các loài hoa',
        cau: [
          'Cô Thư mang theo cuốn vở trắng rủ em ra vườn hoa Đà Lạt ghi tên từng loại cây.',
          'Cô đọc cho em nghe truyền thuyết về hoa dã quỳ vàng rực mỗi độ cuối thu.',
          'Em nắn nót vẽ lại hình chiếc lá nhỏ bên lề trang giấy.',
          'Hai cô trò cười vui khi thấy một chú bướm vàng đậu ngay lên góc vở.'
        ]
      },
      {
        tim: 3,
        khu: 'yard',
        tieuDe: 'Tủ sách nhỏ dưới gốc cổ thụ',
        cau: [
          'Giữa sân trường, cô Thư cùng em mang hai hộp sách truyện đặt dưới tán cây cổ thụ.',
          'Các bạn đi ngang qua đều thích thú dừng lại chọn cho mình một quyển sách mỏng.',
          'Cô bảo sách hay nhất là sách được chuyền tay qua thật nhiều bạn nhỏ.',
          'Nhìn sân trường rộn ràng tiếng đọc bài, mắt cô Thư ánh lên niềm vui dịu dàng.'
        ]
      },
      {
        tim: 4,
        khu: 'picnic',
        tieuDe: 'Buổi kể chuyện trên thảm cỏ',
        cau: [
          'Cuối tuần, cô Thư trải khăn ca-rô ở khu picnic và mời em cùng nghe đọc truyện cổ tích.',
          'Giọng cô kể trầm ấm hòa cùng tiếng lá thông reo làm câu chuyện sống động lạ thường.',
          'Đọc xong chương cuối, cô hỏi em nếu là nhân vật chính thì em sẽ làm gì.',
          'Em hào hứng kể một kết thúc mới khiến cô bật cười khen sáng tạo.'
        ]
      },
      {
        tim: 5,
        khu: 'culture',
        tieuDe: 'Tấm thẻ bạn đọc danh dự',
        cau: [
          'Trong sân Nhà văn hóa trang trọng, cô Thư trao cho em tấm thẻ bạn đọc đặc biệt.',
          'Trên tấm thẻ vẽ hình chiếc đèn lồng nhỏ và dòng chữ chúc em luôn giữ niềm say mê học hỏi.',
          'Cô cảm ơn em vì luôn phụ cô sắp xếp kệ sách gọn gàng sau mỗi giờ đọc.',
          'Em hứa sẽ cùng cô viết thêm thật nhiều câu chuyện đẹp cho các em nhỏ trên đảo.'
        ]
      }
    ]
  },

  'chi-mai': {
    ten: 'Chị Mai',
    vai: 'Giáo viên Âm nhạc',
    sinh: { mua: 'ha', ngay: 26 },
    thich: ['hoa-tulip-sp', 'dau-tay-sp', 'mon-vk-chengo', 'sua-bo', 'cam-sp'],
    ghet: ['ot-sp', 'moi-giun', 'ca-tuoi'],
    binh: 'Cảm ơn em nhé, dễ thương ghê luôn!',
    loi: {
      chao: [
        'La la la~ Chào em! Hôm nay em muốn nghe đàn piano hay tiếng đàn tranh dịu êm nào?',
        'Mỗi ngày nghe một giai điệu vui, tâm trạng sẽ nhẹ như mây bay đấy!',
        'Phòng nhạc luôn sẵn sàng cùng em tập một khúc hát mới nhé!'
      ],
      quaThich: [
        'Oa, đúng món chị mê tít luôn! Cảm ơn em nhiều thật nhiều nhé!',
        'Món quà ngọt ngào như một nốt nhạc vui vậy đó, chị cảm ơn em!'
      ],
      quaGhet: [
        'Úi, món này hơi khác gu của phòng nhạc rồi em ơi, chị gửi lại nhé.',
        'Chị cảm ơn nha, nhưng ăn hay cầm thứ này rồi chơi đàn thì không tiện lắm đâu!'
      ],
      sinhNhat: [
        'Quà sinh nhật của em làm chị muốn đánh ngay một bản nhạc chúc mừng thật rộn ràng!'
      ]
    },
    canh: [
      {
        tim: 1,
        khu: 'music',
        tieuDe: 'Nốt nhạc đầu tiên trên phím đàn',
        cau: [
          'Trong phòng âm nhạc, chị Mai nhẹ nhàng lướt tay trên hàng phím trắng đen của cây piano.',
          'Chị bảo em đặt thử năm ngón tay lên năm phím đầu tiên để gõ nhịp bài đồng dao quen thuộc.',
          'Dù có lúc bấm nhầm một nốt, chị vẫn cười khích lệ em thử lại chậm rãi.',
          'Khi cả đoạn nhạc vang lên tròn trịa, hai chị em cùng vỗ tay thích thú.'
        ]
      },
      {
        tim: 2,
        khu: 'hall',
        tieuDe: 'Ánh đèn trên sân khấu lớn',
        cau: [
          'Chị Mai dẫn em lên sân khấu hội trường lớn để tập làm quen với micro.',
          'Lúc đầu nhìn hàng ghế khán giả rộng lớn, em hơi run giọng không dám hát to.',
          'Chị đứng ngay bên cạnh bắt nhịp bằng hai bàn tay ấm áp.',
          'Tiếng hát vang lên trong trẻo khiến em tự tin mỉm cười suốt cả bài.'
        ]
      },
      {
        tim: 3,
        khu: 'flowerfield',
        tieuDe: 'Nghe gió hát giữa đồng hoa',
        cau: [
          'Chiều hè, chị Mai rủ em ra cánh đồng hoa để tìm cảm hứng viết một bài hát ngắn.',
          'Chị bảo tiếng cối xay gió quay chậm rãi và tiếng ong bay đều là nhịp điệu tự nhiên.',
          'Em ngân nga một câu hát về những bông hướng dương rực rỡ dưới nắng.',
          'Chị nhanh tay ghi ngay giai điệu ấy vào cuốn sổ nhạc nhỏ mang bên mình.'
        ]
      },
      {
        tim: 4,
        khu: 'lake',
        tieuDe: 'Đàn guitar bên bờ hồ Koi',
        cau: [
          'Hoàng hôn xuống, chị Mai ôm cây đàn guitar ngồi bên cầu gỗ hồ cá Koi.',
          'Tiếng đàn mộc mạc hòa vào tiếng cá quẫy nhẹ dưới mặt nước lấp lánh.',
          'Chị dạy em vỗ tay theo nhịp 3/4 êm đềm như sóng vỗ bờ.',
          'Khách đi dạo qua cầu đều dừng chân lắng nghe rồi mỉm cười vỗ tay.'
        ]
      },
      {
        tim: 5,
        khu: 'cho-dem',
        tieuDe: 'Đêm nhạc nhỏ dưới ánh đèn lồng',
        cau: [
          'Tại góc chợ đêm lung linh ánh đèn, chị Mai cùng em biểu diễn bài hát vừa sáng tác chung.',
          'Tiếng đàn tranh hòa cùng giọng hát trong trẻo vang khắp khu phố vui nhộn.',
          'Biểu diễn xong, chị tặng em chiếc kẹp nốt nhạc nhỏ làm kỷ niệm tình chị em.',
          'Em cảm thấy âm nhạc đã giúp cả đảo Rubik thêm gắn kết và rộn ràng tiếng cười.'
        ]
      }
    ]
  },

  'ban-minh': {
    ten: 'Bạn Minh',
    vai: 'Bạn học câu lạc bộ Rubik',
    sinh: { mua: 'xuan', ngay: 27 },
    thich: ['rubik-3x3', 'mon-vk-comchien', 'chuoi-sp', 'khoai-tay-sp', 'vai-sp'],
    ghet: ['ot-sp', 'hanh-la-sp', 'moi-giun'],
    binh: 'Cảm ơn cậu nha! Quà gì từ cậu mình cũng thấy vui hết.',
    loi: {
      chao: [
        'Chào cậu! Hôm nay tụi mình thi xoay một lượt Rubik 3D không?',
        'Mình vừa học được thêm một mẹo xoay tầng cuối nhanh hơn hẳn luôn đó!',
        'Ở công viên Tượng đài Rubik lúc nào cũng mát, qua chơi với mình nhé!'
      ],
      quaThich: [
        'Trời ơi đỉnh quá! Đúng món mình khoái nhất luôn, cảm ơn cậu nhiều nha!',
        'Cậu hiểu ý mình ghê, có món này nạp năng lượng xong là xoay Rubik vèo vèo!'
      ],
      quaGhet: [
        'Ui… mình không ăn được món này đâu cậu ơi, cay hoặc lạ mùi quá!',
        'Hehe cảm ơn cậu nha, nhưng món này chắc mình nhường lại cho cậu đó!'
      ],
      sinhNhat: [
        'Tuyệt vời! Quà sinh nhật đầu tiên trong ngày của mình là từ cậu đó, cảm ơn bạn thân!'
      ]
    },
    canh: [
      {
        tim: 1,
        khu: 'rubikpark',
        tieuDe: 'Cuộc hẹn dưới tượng đài Rubik',
        cau: [
          'Dưới chân khối Rubik khổng lồ ở công viên, Minh đang mải mê bấm đồng hồ tự tập.',
          'Thấy em bước tới, Minh vui vẻ đưa cho em một khối Rubik dự phòng còn mới tinh.',
          'Hai đứa ngồi trên ghế đá thử tráo màu rồi đếm một hai ba cùng xoay.',
          'Dù chưa xong hết sáu mặt, tiếng cười giòn tan đã vang khắp góc công viên.'
        ]
      },
      {
        tim: 2,
        khu: 'rubik',
        tieuDe: 'Chia sẻ bí kíp tầng hai',
        cau: [
          'Giờ ra chơi ở lớp Rubik, Minh kéo ghế ngồi cạnh để chỉ cho em mẹo ghép cạnh tầng hai.',
          'Cậu ấy dùng mấy câu vè vui tai khiến công thức khô khan bỗng dễ nhớ lạ thường.',
          'Chỉ sau vài lượt thử, em đã tự xoay xong hai tầng liền mạch không cần nhìn giấy.',
          'Minh giơ tay đập tay ăn mừng với em thật rôm rả.'
        ]
      },
      {
        tim: 3,
        khu: 'rubikyard',
        tieuDe: 'Cổ vũ trên bục trao giải',
        cau: [
          'Hôm thi giao lưu ở sân Rubik, Minh bị rơi khối vuông ngay lúc gần về đích.',
          'Thay vì buồn bã, cậu ấy nhặt lên xoay nốt đến giây cuối cùng.',
          'Em đứng bên dưới reo hò cổ vũ thật lớn cho tinh thần không bỏ cuộc của bạn.',
          'Minh bước xuống sân, cười bảo có bạn cổ vũ là thấy thắng lợi rồi.'
        ]
      },
      {
        tim: 4,
        khu: 'playground',
        tieuDe: 'Chiều vui ở sân chơi ngoài trời',
        cau: [
          'Nghỉ giải lao khỏi công thức Rubik, Minh rủ em ra sân chơi trượt cầu tuột.',
          'Hai đứa thi nhau xem ai đu xích đu chạm tán lá cao hơn.',
          'Minh kể ước mơ lớn lên sẽ thiết kế một khối Rubik có thể phát nhạc vui nhộn.',
          'Em hứa sẽ làm người đầu tiên chơi thử phát minh đó của cậu ấy.'
        ]
      },
      {
        tim: 5,
        khu: 'nha-cay',
        tieuDe: 'Căn cứ bí mật trên tán cây',
        cau: [
          'Minh dẫn em leo lên nhà trên cây, nơi cậu ấy cất một bộ sưu tập Rubik gỗ tự sơn màu.',
          'Từ ban công gỗ nhìn xuống, cả trường học và công viên hiện ra nhỏ xinh như mô hình.',
          'Minh tặng em khối Rubik gỗ có chữ ký chung của hai đứa ở mặt màu vàng.',
          'Cả hai hẹn sẽ cùng nhau hướng dẫn các em nhỏ khóa sau biết chơi Rubik thật vui.'
        ]
      }
    ]
  },

  'ban-vy': {
    ten: 'Bạn Vy',
    vai: 'Bạn học sân trượt patin',
    sinh: { mua: 'dong', ngay: 22 },
    thich: ['dau-tay-sp', 'mon-vk-sinhtoxoai', 'hoa-huong-duong-sp', 'mon-vk-chuoichien', 'xoai-sp'],
    ghet: ['moi-giun', 'ca-tuoi', 'ot-sp'],
    binh: 'Cảm ơn cậu nhé, dễ thương quá đi!',
    loi: {
      chao: [
        'Hế lô cậu! Mang giày patin vào lướt một vòng sân bóng bay với mình đi!',
        'Trượt patin nhớ hơi khuỵu gối một chút là giữ thăng bằng siêu êm luôn đó.',
        'Hôm nay nhạc ở sân patin vui cực kỳ, qua đây nhảy nhót cùng tụi mình nha!'
      ],
      quaThich: [
        'Á á thích xỉu! Món này ngon và hợp gu mình cực kỳ luôn, cảm ơn cậu nha!',
        'Cậu chọn quà đỉnh thật sự, mình vui muốn trượt thêm ba vòng sân nữa luôn!'
      ],
      quaGhet: [
        'Hic, món này mình hơi sợ hoặc không quen ăn đâu cậu ơi, đừng giận mình nha.',
        'Cảm ơn cậu đã tặng, nhưng chắc mình nhường lại cho bạn khác hợp hơn nhé!'
      ],
      sinhNhat: [
        'Sinh nhật mùa đông mà có quà của cậu thế này là ấm áp hết sẩy luôn! Cảm ơn bạn hiền!'
      ]
    },
    canh: [
      {
        tim: 1,
        khu: 'patin',
        tieuDe: 'Đôi giày patin đầu tiên',
        cau: [
          'Tại quầy thuê giày sân patin, Vy giúp em chọn một đôi giày bánh xe phát sáng thật vừa chân.',
          'Lúc mới đứng dậy, em hơi loạng choạng suýt ngồi bệt xuống sàn.',
          'Vy nắm nhẹ hai tay em, đi giật lùi từng bước chậm để em quen cảm giác lướt.',
          'Cuối buổi, em đã tự trượt được một vòng quanh cổng bóng bay đầy tự hào.'
        ]
      },
      {
        tim: 2,
        khu: 'yard',
        tieuDe: 'Nhảy dây và cười vang sân trường',
        cau: [
          'Giờ ra chơi, Vy rủ em cùng các bạn chơi nhảy dây ở khoảng sân gần đài phun nước.',
          'Vy xoay dây rất đều tay và còn hát đồng dao bắt nhịp cho mọi người.',
          'Em nhảy liền được hai mươi cái không vướng làm cả nhóm reo hò ầm ĩ.',
          'Nắng sớm chiếu qua bọt nước đài phun tạo thành một chiếc cầu vồng nhỏ xíu.'
        ]
      },
      {
        tim: 3,
        khu: 'flowerfield',
        tieuDe: 'Chụp ảnh bên xe đạp giỏ hoa',
        cau: [
          'Chiều cuối tuần, Vy mang máy ảnh nhỏ rủ em ra cánh đồng hoa chụp bộ ảnh lưu niệm.',
          'Hai đứa thay nhau tạo dáng thật vui bên chiếc xe đạp có giỏ hoa rực rỡ.',
          'Vy bảo bức ảnh đẹp nhất là bức hai đứa đang cười tít mắt vì gió thổi bay tóc.',
          'Cậu ấy hứa sẽ rửa hai tấm ảnh giống hệt nhau để mỗi đứa giữ một tấm.'
        ]
      },
      {
        tim: 4,
        khu: 'picnic',
        tieuDe: 'Bữa xế trái cây trên thảm cỏ',
        cau: [
          'Sau buổi tập thể thao, Vy trải tấm thảm caro ở khu picnic và bày ra đĩa trái cây mát lạnh.',
          'Vy kể ngày mới tập patin cậu ấy cũng từng ngã mấy lần nhưng luôn đứng dậy phủi bụi cười trừ.',
          'Câu chuyện của bạn làm em thấy mọi kỹ năng khó đều có thể học được nếu kiên trì.',
          'Gió mát thổi qua ngọn thông khiến buổi chiều trôi qua nhẹ tênh.'
        ]
      },
      {
        tim: 5,
        khu: 'beach',
        tieuDe: 'Chạy chân trần trên cát mịn',
        cau: [
          'Chiều mùa hạ, Vy hẹn em ra bãi cát trắng bờ biển để thả chân trần chạy thi với sóng.',
          'Vy vẽ lên cát hai hàng giày patin có cánh như biểu tượng tình bạn của hai đứa.',
          'Cậu ấy tặng em một chiếc vòng tay kết dây màu hồng nắng rất xinh.',
          'Cả hai cùng ngồi ngắm chân trời xa và hẹn mùa hè năm sau sẽ tập thêm điệu trượt mới.'
        ]
      }
    ]
  },

  'ban-long': {
    ten: 'Bạn Long',
    vai: 'Bạn học sân trượt ván',
    sinh: { mua: 'ha', ngay: 4 },
    thich: ['mon-vk-bapnuong', 'ngo-sp', 'dua-hau-sp', 'ong-nhom', 'mon-vk-trungchien'],
    ghet: ['hoa-cuc-sp', 'sua-de', 'moi-giun'],
    binh: 'Cảm ơn cậu nha! Quà này ổn áp đấy!',
    loi: {
      chao: [
        'Yo! Chào cậu nhé! Qua sân trượt ván xem mình tập cú nhảy Ollie mới không?',
        'Nhớ đội mũ bảo hiểm đầy đủ trước khi thử dốc trượt nha bạn hiền!',
        'Trời đẹp thế này mà không ra ngoài vận động thì phí lắm đó!'
      ],
      quaThich: [
        'Quá chất luôn! Món này đúng kiểu nạp pin cho dân thể thao tụi mình đó!',
        'Cảm ơn cậu nhiều nha! Chia đôi ăn cùng nhau lúc nghỉ giữa hiệp thì hết ý!'
      ],
      quaGhet: [
        'Ơ… món này hình như không hợp với kiểu vận động mạnh của mình lắm cậu ơi.',
        'Cảm ơn cậu nhé, nhưng mình nhường món này lại cho cậu dùng cho tiện nha!'
      ],
      sinhNhat: [
        'Tuyệt cú mèo! Cảm ơn cậu đã nhớ sinh nhật đầu hè của mình nhé!'
      ]
    },
    canh: [
      {
        tim: 1,
        khu: 'skate',
        tieuDe: 'Cú bật ván đầu tiên',
        cau: [
          'Tại sân trượt ván, Long đang tập lướt qua con dốc gỗ với dáng đứng cực kỳ vững vàng.',
          'Thấy em đứng nhìn chăm chú, Long mời em thử đặt chân lên chiếc ván màu xanh lá.',
          'Cậu ấy giữ nhẹ vai giúp em giữ thăng bằng rồi đẩy ván trượt êm trên mặt sân phẳng.',
          'Em cười khoái chí khi tự lướt đi được một đoạn dài đầu tiên.'
        ]
      },
      {
        tim: 2,
        khu: 'basket',
        tieuDe: 'Cuộc thi ném bóng ba điểm',
        cau: [
          'Không chỉ mê ván trượt, Long còn hay ra sân bóng rổ tập ném vào mỗi buổi chiều.',
          'Hai đứa chia phiên chuyền bóng cho nhau rồi thi xem ai ném trúng vành rổ nhiều hơn.',
          'Long chỉ em cách nhún nhẹ cổ tay để quả bóng bay theo đường cong đẹp mắt.',
          'Khi quả bóng cuối cùng rơi gọn vào lưới, cả hai hò reo đập tay ăn mừng.'
        ]
      },
      {
        tim: 3,
        khu: 'yard',
        tieuDe: 'Chạy tiếp sức quanh sân trường',
        cau: [
          'Trong buổi luyện tập ở sân trường, em và Long cùng đứng chung một đội chạy tiếp sức.',
          'Long dặn em đừng vội chạy quá nhanh từ đầu mà hãy giữ nhịp thở đều đặn.',
          'Khoảnh khắc cậu ấy trao chiếc gậy gỗ sang tay em diễn ra trơn tru không một nhịp trễ.',
          'Về đích xong, hai đứa ngồi trên thềm quảng trường cùng uống nước mát thật sảng khoái.'
        ]
      },
      {
        tim: 4,
        khu: 'busstop',
        tieuDe: 'Chuyến xe buýt ngắm toàn đảo',
        cau: [
          'Một buổi chiều rảnh rỗi, Long rủ em lên chuyến xe buýt màu vàng đi một vòng quanh đảo.',
          'Ngồi cạnh cửa sổ, Long dùng ống nhòm chỉ cho em thấy ngọn hải đăng từ xa tít.',
          'Cậu ấy kể mình thích đi khắp nơi xem các bạn ở khu khác vui chơi thế nào.',
          'Chuyến xe đi qua chợ quê, công viên rồi quay về cổng trường đúng lúc nắng dịu.'
        ]
      },
      {
        tim: 5,
        khu: 'pier',
        tieuDe: 'Ngồi cầu cảng ngắm hoàng hôn',
        cau: [
          'Long hẹn em ra mũi cầu cảng đón gió biển khi mặt trời bắt đầu chuyển màu cam ấm.',
          'Cậu ấy móc từ ba lô ra một miếng dán hình tia chớp tặng em dán lên ván trượt.',
          'Long bảo có người bạn đồng hành tin cậy còn vui hơn lập kỷ lục một mình nhiều.',
          'Hai đứa ngồi đung đưa chân trên cầu gỗ, nhìn đàn hải âu chao liệng trên sóng biển.'
        ]
      }
    ]
  },

  'ban-nhi': {
    ten: 'Bạn Nhi',
    vai: 'Bạn học mê cờ và đọc sách',
    sinh: { mua: 'thu', ngay: 27 },
    thich: ['but-chi', 'compa', 'mon-vk-chuoichien', 'mon-vk-supbingo', 'nhan-sp'],
    ghet: ['moi-tom', 'ca-tuoi', 'ot-sp'],
    binh: 'Cảm ơn cậu nhiều nha, món quà dễ thương lắm!',
    loi: {
      chao: [
        'Chào cậu! Lát nữa rảnh tụi mình đánh một ván cờ caro vui vẻ nhé?',
        'Mình mới tìm ra một cách sắp nước đi khá hay, thử đấu với mình không nào?',
        'Chúc cậu hôm nay làm bài tập thật nhanh để còn thời gian đi dạo đảo!'
      ],
      quaThich: [
        'Ui thích quá đi! Đúng món mình cực kỳ ưng luôn, cảm ơn cậu nha!',
        'Cậu tinh tế ghê, món quà này giúp mình học và giải trí đều vui!'
      ],
      quaGhet: [
        'Á… món này mùi hơi nồng hoặc cay quá đối với mình mất rồi cậu ơi.',
        'Cảm ơn cậu nhiều nha, nhưng chắc mình xin phép không nhận món này đâu.'
      ],
      sinhNhat: [
        'Ôi, sinh nhật cuối thu mà được cậu tặng quà thế này thì hạnh phúc quá chừng!'
      ]
    },
    canh: [
      {
        tim: 1,
        khu: 'yard',
        tieuDe: 'Bàn cờ caro trên ghế đá',
        cau: [
          'Dưới hàng cây sân trường, Nhi đang kẻ một bàn cờ caro thật thẳng bằng bút chì lên giấy nháp.',
          'Cậu ấy mời em cầm quân O đánh trước để thử sức một ván giao hữu.',
          'Hai đứa vừa suy nghĩ vừa trò chuyện rôm rả về các bài học trong tuần.',
          'Kết thúc ván cờ hòa nhau, cả hai cùng bật cười vì nước đi cuối quá bất ngờ.'
        ]
      },
      {
        tim: 2,
        khu: 'chess',
        tieuDe: 'Ghi chép chiến thuật cờ vua',
        cau: [
          'Trong lớp cờ vua, Nhi ngồi ngay ngắn bên bàn gỗ, cẩn thận vẽ sơ đồ các đường đi của quân Tượng.',
          'Cậu ấy chia sẻ với em mẹo nhớ tên các cột và hàng trên bàn cờ bằng chữ cái.',
          'Nhờ sự hướng dẫn tỉ mỉ của Nhi, em đọc hiểu bản ghi ván đấu nhanh hơn hẳn.',
          'Nhi mỉm cười bảo hai đứa cùng tiến bộ thì câu lạc bộ càng thêm vui.'
        ]
      },
      {
        tim: 3,
        khu: 'thu-vien',
        tieuDe: 'Trang vở toán hình ngăn nắp',
        cau: [
          'Chiều mưa nhẹ, em và Nhi ngồi cạnh nhau trong thư viện để ôn bài Hình học.',
          'Nhi lấy chiếc com-pa xoay nhẹ một vòng tròn đều tăm tắp trên trang giấy trắng.',
          'Cậu ấy kiên nhẫn chỉ lại cho em từng bước dựng đường thẳng song song thật chuẩn.',
          'Làm xong hết bài tập sớm, hai đứa thưởng cho mình mười phút đọc truyện tranh vui.'
        ]
      },
      {
        tim: 4,
        khu: 'lotus',
        tieuDe: 'Đèn lồng nhỏ bên đầm sen',
        cau: [
          'Dịp gió thu mát lành, Nhi rủ em ra ghế đá đầm sen gấp những chiếc đèn giấy nhỏ.',
          'Nhi khéo tay gấp từng nếp giấy vuông vức thành hình hoa sen hồng xinh xắn.',
          'Cậu ấy kể ngày bé thường cùng bà ngồi gấp giấy mỗi buổi tối trước sân nhà.',
          'Hai bông hoa giấy đặt cạnh mặt nước trông dịu dàng như bức tranh mùa thu.'
        ]
      },
      {
        tim: 5,
        khu: 'dalat',
        tieuDe: 'Cốc cacao ấm ở phố núi',
        cau: [
          'Cuối tuần, Nhi cùng em dạo chơi qua khu phố Đà Lạt đầy hoa cẩm tú cầu.',
          'Hai đứa ngồi ở bàn gỗ ngoài tiệm bánh ngắm mái ngói đỏ trong gió se lạnh.',
          'Nhi tặng em một chiếc kẹp sách hình hoa sen tự cậu ấy vẽ màu nước.',
          'Cả hai hứa sẽ giữ mãi thói quen cùng học, cùng chơi thật vui suốt năm học mới.'
        ]
      }
    ]
  },

  'ban-han': {
    ten: 'Bạn Hân',
    vai: 'Bạn học yêu trồng hoa',
    sinh: { mua: 'xuan', ngay: 12 },
    thich: ['hoa-tulip-sp', 'hoa-hong-sp', 'hat-hoa-huong-duong', 'kinh-lup', 'mon-vk-nomdualeo'],
    ghet: ['ca-tuoi', 'moi-giun', 'ot-sp'],
    binh: 'Cảm ơn cậu nhé, mình rất trân trọng món quà này!',
    loi: {
      chao: [
        'Chào cậu! Sáng nay cậu đã tưới nước cho luống hoa nào chưa?',
        'Nhìn mầm cây nhú lá non mỗi sáng thấy lòng vui hẳn lên cậu nhỉ!',
        'Nếu cậu tìm thấy loài hoa lạ nào trên đảo, nhớ gọi mình ra ngắm cùng nhé!'
      ],
      quaThich: [
        'Ôi xinh quá trời! Đúng thứ mình yêu thích nhất luôn, cảm ơn cậu nhiều lắm!',
        'Món quà tuyệt vời này làm khu vườn nhỏ trong lòng mình nở hoa luôn rồi!'
      ],
      quaGhet: [
        'Úi chà, món này hơi khó giữ gần vườn hoa của mình rồi cậu ơi.',
        'Cảm ơn cậu nha, nhưng chắc món này hợp với góc bếp hoặc hồ câu hơn đó!'
      ],
      sinhNhat: [
        'Sinh nhật mùa xuân nhận được quà của cậu thật ấm lòng! Chúc cả hai tụi mình luôn rạng rỡ như hoa!'
      ]
    },
    canh: [
      {
        tim: 1,
        khu: 'garden',
        tieuDe: 'Chiếc kính lúp soi giọt sương',
        cau: [
          'Sáng sớm ở vườn hoa Đà Lạt, Hân đang cúi xuống quan sát cánh hoa hồng qua chiếc kính lúp.',
          'Cậu ấy gọi em lại xem giọt sương tròn vo đang long lanh trên mép lá xanh.',
          'Hân kể mỗi loài hoa đều thức dậy vào một giờ riêng tùy theo ánh nắng.',
          'Em thích thú lắng nghe như vừa khám phá ra một khu vườn bí mật.'
        ]
      },
      {
        tim: 2,
        khu: 'flowerfield',
        tieuDe: 'Gieo hạt bên cối xay gió',
        cau: [
          'Hân mang theo một túi hạt giống nhỏ rủ em ra khoảng đất trống bên cánh đồng hoa.',
          'Hai đứa nhẹ nhàng vùi hạt xuống đất ẩm rồi tưới từng gáo nước vừa đủ.',
          'Hân bảo trồng cây dạy mình biết chờ đợi và chăm chút từng chút một mỗi ngày.',
          'Cánh cối xay gió quay chậm rãi phía sau làm buổi sáng thêm phần thơ mộng.'
        ]
      },
      {
        tim: 3,
        khu: 'nong-trai-dao',
        tieuDe: 'Thăm vườn cây ăn quả trên đảo',
        cau: [
          'Hôm nay Hân dẫn em đi thăm dãy cây ăn quả xanh rì ở Nông trại Đảo.',
          'Cậu ấy phân biệt từng tán lá xoài, lá cam, lá bưởi cực kỳ rành rọt.',
          'Hai đứa dừng lại giúp nhặt vài chiếc lá khô quanh gốc cây cho vườn thêm sạch.',
          'Những chú ong bay vo ve từ thùng gỗ gần đó làm không khí thêm sinh động.'
        ]
      },
      {
        tim: 4,
        khu: 'picnic',
        tieuDe: 'Bữa trưa xanh mát khu picnic',
        cau: [
          'Hân tự tay chuẩn bị đĩa nộm dưa leo giòn mát mang ra bãi cỏ picnic mời em ăn thử.',
          'Cậu ấy hãnh diện khoe mọi nguyên liệu đều do chính tay hai đứa góp sức trồng nên.',
          'Vị chua thanh và đậu phộng bùi béo ngon hơn hẳn những món mua vội ngoài hàng.',
          'Hai đứa ăn xong liền nằm ngắm mây trôi bồng bềnh trên ngọn thông.'
        ]
      },
      {
        tim: 5,
        khu: 'nha-cay',
        tieuDe: 'Chậu hoa nhỏ bên cửa sổ',
        cau: [
          'Hân mang lên nhà trên cây một chậu hoa tulip nhỏ xíu vừa nở chúm chím.',
          'Cậu ấy đặt chậu hoa ngay bệ cửa sổ đầy nắng và nói đây là kỷ niệm tình bạn của cả hai.',
          'Từ đó mỗi lần leo lên nhà trên cây, em đều thấy chậu hoa rực sắc xuân đón chào.',
          'Cả hai hẹn mùa nào cũng sẽ trồng thêm một loài hoa mới tô điểm cho đảo Rubik.'
        ]
      }
    ]
  },

  'bac-nam': {
    ten: 'Bác Năm',
    vai: 'Bác nông dân',
    sinh: { mua: 'ha', ngay: 17 },
    thich: ['lua-sp', 'bao-thuc-an', 'mon-vk-canhrau', 'mon-vk-bapnuong', 'mit-sp'],
    ghet: ['compa', 'thuoc-ke', 'moi-tom'],
    binh: 'Bác cảm ơn cháu nhiều nhé! Cháu ngoan và chu đáo quá.',
    loi: {
      chao: [
        'Chào cháu! Sáng nay đất ẩm mát trời lắm, ra ruộng thăm cây với bác không?',
        'Ở nông trại trên đảo, cây nào cũng hiền — cứ tưới đều là xanh tốt ngay thôi!',
        'Đàn gà đàn bò nghe tiếng bước chân quen là mừng rỡ chạy lại liền đó cháu!'
      ],
      quaThich: [
        'Chà chà, đúng thứ bác ưng bụng nhất luôn! Bác cảm ơn cháu nhiều lắm nha!',
        'Quý hóa quá cháu ơi! Có món này bồi bổ là bác làm việc khỏe re cả buổi chiều.'
      ],
      quaGhet: [
        'Ồi, thứ này bác làm ruộng quanh năm không rành dùng đâu cháu ạ!',
        'Bác cảm ơn lòng tốt của cháu, nhưng cháu cất vào túi đi học hoặc đi biển nhé!'
      ],
      sinhNhat: [
        'Cảm ơn cháu nhớ ngày sinh nhật bác giữa mùa hạ nắng vàng! Vườn trái cây hôm nay ngọt hẳn lên!'
      ]
    },
    canh: [
      {
        tim: 1,
        khu: 'nong-trai-dao',
        tieuDe: 'Đường cày thẳng bên năm luống rau',
        cau: [
          'Sáng tinh mơ ở Nông trại Đảo, bác Năm đang cầm cuốc kiểm tra từng ô đất ẩm.',
          'Bác chỉ cho em cách đứng ngay hàng để cuốc luống rau thật vuông vức gọn gàng.',
          'Bác dặn không cần vội vàng, ở đây cây lớn theo nhịp bình yên của nắng và nước.',
          'Em cuốc xong luống đầu tiên, mồ hôi lấm tấm nhưng thấy vui lạ thường.'
        ]
      },
      {
        tim: 2,
        khu: 'farm',
        tieuDe: 'Giờ cho đàn vật nuôi ăn sáng',
        cau: [
          'Tại chuồng gà và bãi cỏ bò dê, bác Năm mở bao thức ăn thơm mùi ngô vàng.',
          'Vừa nghe tiếng bác gọi quen thuộc, đàn gà con chạy lúp xúp vây quanh máng gỗ.',
          'Em rải từng nắm thóc nhẹ nhàng cho chúng ăn rồi thử vuốt ve chú thỏ trắng.',
          'Bác Năm cười hiền bảo chăm thú vui vẻ thì chúng cũng tặng lại mình những sản vật tươi ngon.'
        ]
      },
      {
        tim: 3,
        khu: 'market',
        tieuDe: 'Gánh nông sản ra chợ quê',
        cau: [
          'Em phụ bác Năm đẩy xe cút kít chở những giỏ cà chua và rau xanh ra sạp chợ quê.',
          'Đi tới đâu mọi người cũng chào hỏi bác Năm rôm rả đầy thân tình.',
          'Bác bảo niềm vui lớn nhất của người trồng trọt là thấy nông sản mình làm ra vào bữa cơm mọi nhà.',
          'Nhìn các sạp hàng đầy màu sắc tươi roi rói, em càng quý công sức lao động hơn.'
        ]
      },
      {
        tim: 4,
        khu: 'pond',
        tieuDe: 'Bóng mát trưa hè bên bờ ao',
        cau: [
          'Xong việc đồng áng buổi trưa, bác Năm hay ra ngồi dưới gốc liễu bên hồ câu nghỉ mát.',
          'Bác kể chuyện ngày mới khai khẩn mảnh đất nông trại trên đảo từ những luống cỏ hoang.',
          'Nhờ bà con và các em học sinh phụ giúp, vườn cây mới sum suê như hôm nay.',
          'Cơn gió nhẹ thổi qua mặt hồ mang theo cảm giác bình yên khó tả.'
        ]
      },
      {
        tim: 5,
        khu: 'culture',
        tieuDe: 'Hũ mật ong mùa thu hoạch',
        cau: [
          'Dịp hội làng ở Nhà văn hóa, bác Năm mang tới một hũ mật ong vàng óng thơm lừng.',
          'Bác trao cho em làm quà kỷ niệm vì đã chăm chỉ phụ bác suốt bốn mùa qua.',
          'Bác bảo em có đôi tay khéo léo và tấm lòng yêu thiên nhiên thật đáng quý.',
          'Em ôm hũ mật ong ấm áp, tự hứa luôn giữ nông trại xanh tươi quanh năm.'
        ]
      }
    ]
  },

  'co-tu': {
    ten: 'Cô Tư',
    vai: 'Chủ sạp chợ quê',
    sinh: { mua: 'thu', ngay: 10 },
    thich: ['ca-chua-sp', 'bi-ngo-sp', 'buoi-sp', 'mon-vk-canhchua', 'trung-ga'],
    ghet: ['compa', 'moi-giun', 'kinh-lup'],
    binh: 'Cô cảm ơn con nhiều nha, con khéo chọn ghê!',
    loi: {
      chao: [
        'Chào con nhé! Hôm nay chợ quê mới về nhiều rau trái tươi rói lắm đây!',
        'Con có nông sản tự trồng hay cá mới câu muốn mang ra sạp trao đổi không nào?',
        'Đi chợ nhớ xem kỹ nhãn hàng, cân đúng đủ ký cho vui lòng cả nhà nha con!'
      ],
      quaThich: [
        'Trời ơi ngon hết sẩy! Hàng tươi rói thế này cô nhìn là mê liền, cảm ơn con nha!',
        'Cảm ơn con nhiều lắm! Có món này cô làm mâm cơm trưa cho cả xóm chợ luôn!'
      ],
      quaGhet: [
        'Ui chao, món này không bày lên sạp rau quả của cô được rồi con ơi!',
        'Cô cảm ơn ý tốt của con nhé, nhưng con đem món này về dùng thì hợp hơn nha!'
      ],
      sinhNhat: [
        'Ôi con nhỏ ngoan quá, nhớ cả ngày sinh nhật cô Tư mùa thu nữa! Cô vui quá trời!'
      ]
    },
    canh: [
      {
        tim: 1,
        khu: 'market',
        tieuDe: 'Sạp rau xanh buổi sớm',
        cau: [
          'Mới sáng sớm, sạp hàng của cô Tư ở Chợ quê đã rộn ràng tiếng nói cười.',
          'Cô thoăn thoắt xếp từng quả cà chua đỏ mọng và bó cải xanh ngay ngắn lên mẹt tre.',
          'Cô dạy em cách nhìn cuống quả tươi để chọn được trái cây chín ngọt tự nhiên.',
          'Ngồi trên chiếc ghế nhựa đỏ nhâm nhi ly trà đá mát, em thấy chợ quê thật gần gũi.'
        ]
      },
      {
        tim: 2,
        khu: 'nong-trai-dao',
        tieuDe: 'Chuyến đi chọn giống ở nông trại',
        cau: [
          'Buổi chiều vãn khách, cô Tư ghé sang Nông trại Đảo thăm vườn cây của em.',
          'Cô trầm trồ khen từng quả bí ngô tròn trịa và những giàn dưa leo xanh mướt.',
          'Cô chia sẻ thêm vài mẹo giữ nông sản tươi lâu sau khi thu hoạch về giỏ.',
          'Em hái tặng cô hai quả dưa leo giòn tan ngay tại luống.'
        ]
      },
      {
        tim: 3,
        khu: 'cho-dem',
        tieuDe: 'Ánh đèn ấm ở chợ đêm',
        cau: [
          'Khi đèn lồng bật sáng khắp chợ đêm, cô Tư đẩy thêm một xe hàng bánh nóng giòn.',
          'Em phụ cô gói từng chiếc bánh bằng lá chuối xanh cho các bạn nhỏ đi dạo.',
          'Mùi ngô nướng mỡ hành và chuối chiên bay thơm lừng cả một góc phố.',
          'Cô Tư bảo thấy mọi người ăn ngon miệng là bao mệt nhọc trong ngày tan biến hết.'
        ]
      },
      {
        tim: 4,
        khu: 'yard',
        tieuDe: 'Gánh trái cây tặng sân trường',
        cau: [
          'Hôm trường có buổi sinh hoạt ngoài trời, cô Tư mang hẳn một giỏ cam tươi tới sân trường.',
          'Em phụ cô chia từng miếng cam ngọt lịm cho các bạn sau giờ chạy nhảy.',
          'Các bạn đồng thanh cảm ơn làm cô Tư cười tít cả mắt.',
          'Cô bảo trẻ con trên đảo khỏe mạnh vui vẻ là cô mừng nhất rồi.'
        ]
      },
      {
        tim: 5,
        khu: 'culture',
        tieuDe: 'Giải nhất hội chợ nông sản',
        cau: [
          'Trong ngày hội mùa thu trước sân Nhà văn hóa, gian hàng chung của cô Tư và em được khen rầm rộ.',
          'Quả bưởi tròn và những rổ rau sạch đạt điểm tuyệt đối từ ban giám khảo.',
          'Cô Tư buộc lên cổ tay em một sợi chỉ đỏ may mắn kèm lời chúc chăm ngoan.',
          'Cả hai cùng giữ kỷ niệm đẹp về những phiên chợ đầy ắp tiếng cười thân thương.'
        ]
      }
    ]
  },

  'bac-ba': {
    ten: 'Bác Ba',
    vai: 'Bác câu cá bên hồ',
    sinh: { mua: 'dong', ngay: 12 },
    thich: ['moi-giun', 'ca-tuoi', 'mon-vk-cakho', 'ngo-sp', 'khoai-lang-sp'],
    ghet: ['compa', 'thuoc-ke', 'hoa-tulip-sp'],
    binh: 'Bác cảm ơn cháu nhé! Cháu hiền lành chu đáo quá.',
    loi: {
      chao: [
        'Chào cháu! Hôm nay mặt hồ yên ả lắm, ra cầu gỗ ngồi buông cần thư giãn nào.',
        'Câu cá không cốt ở bắt thật nhiều đâu cháu, cốt ở lúc nhìn phao trôi cho lòng nhẹ nhõm.',
        'Nhớ nhé, câu trúng rùa nhỏ thì thả nhẹ về hồ cho nó bơi cùng bạn!'
      ],
      quaThich: [
        'Chà! Đúng đồ nghề với món tủ của bác luôn rồi, cảm ơn cháu nhiều nhé!',
        'Quý quá cháu ơi! Có món này ngồi bên hồ tới chiều cũng chẳng thấy đói.'
      ],
      quaGhet: [
        'Khà khà, món này chắc để cháu mang lên lớp học thì đúng chỗ hơn bác ạ!',
        'Bác cảm ơn nha, nhưng ở bờ ao bác chỉ quen dùng mồi câu với cần trúc thôi.'
      ],
      sinhNhat: [
        'Mùa đông gió lạnh mà cháu ghé mừng sinh nhật bác thế này, ấm lòng lắm cháu ơi!'
      ]
    },
    canh: [
      {
        tim: 1,
        khu: 'pond',
        tieuDe: 'Ngồi câu trên cầu gỗ bờ hồ',
        cau: [
          'Bác Ba ngồi điềm tĩnh trên chiếc cầu gỗ nhỏ giữa hồ câu, đội chiếc nón lá sờn mép.',
          'Bác đưa cho em chiếc cần trúc nhẹ và chỉ cách móc mồi giun gọn gàng.',
          'Bác dặn khi phao nhấp nhô thì đừng vội giật, đợi phao chìm hẳn mới kéo êm tay.',
          'Con cá rô phi đầu tiên nhảy lên mặt nước làm em reo vang cả bờ hồ.'
        ]
      },
      {
        tim: 2,
        khu: 'lotus',
        tieuDe: 'Chú rùa nhỏ bên lá sen xanh',
        cau: [
          'Sáng sớm ở đầm sen, em bất ngờ kéo lên một chú rùa nhỏ xinh xắn.',
          'Bác Ba cười hiền chỉ cho em thấy chú rùa đang rụt cổ ngơ ngác.',
          'Bác bảo rùa sống dưới hồ giúp giữ hệ sinh thái cân bằng nên tụi mình thả nó về nước.',
          'Chú rùa bơi khuất sau tán lá sen như quay đầu chào hai bác cháu.'
        ]
      },
      {
        tim: 3,
        khu: 'lake',
        tieuDe: 'Ngắm đàn cá Koi lượn vòng',
        cau: [
          'Bác Ba dẫn em sang hồ cá Koi nghe tiếng nước róc rách qua bậc đá.',
          'Bác rải vài hạt cám xuống mặt nước, lập tức cả đàn cá đỏ trắng bơi tụ lại rực rỡ.',
          'Bác kể có những chú cá Koi đã sống ở hồ này từ hồi ngôi trường mới xây dựng.',
          'Nhìn mặt nước yên bình, bao chuyện vội vàng trong ngày đều dịu lại.'
        ]
      },
      {
        tim: 4,
        khu: 'market',
        tieuDe: 'Góp cá tươi cho nồi canh chua',
        cau: [
          'Chiều về, bác Ba cùng em mang giỏ cá tươi vừa câu ghé ngang sạp chợ quê.',
          'Hai bác cháu trao đổi ít cá lấy rau xanh và cà chua đỏ để nấu bữa chiều.',
          'Bác dặn ăn cá rất tốt cho trí nhớ, nhất là với các bạn nhỏ hay xoay Rubik.',
          'Cả khu chợ rộn ràng tiếng hỏi thăm khi thấy giỏ cá bạc lấp lánh.'
        ]
      },
      {
        tim: 5,
        khu: 'picnic',
        tieuDe: 'Chiếc cần câu trúc khắc tên',
        cau: [
          'Trong buổi dã ngoại bên bờ hồ khu picnic, bác Ba lấy ra một chiếc cần câu trúc mới tinh.',
          'Trên thân cần bác khắc khéo léo hình con cá nhỏ và tên của em.',
          'Bác nói em đã học được đức tính kiên nhẫn tuyệt vời của người câu cá.',
          'Mỗi khi cầm chiếc cần này ra bờ nước, em lại nhớ lời dặn sống chậm và yêu thiên nhiên của bác.'
        ]
      }
    ]
  },

  'chu-hai': {
    ten: 'Chú Hải',
    vai: 'Chú ngư dân bến tàu',
    sinh: { mua: 'ha', ngay: 12 },
    thich: ['moi-tom', 'ong-nhom', 'mon-vk-canhchua', 'dua-hau-sp', 'chanh-sp'],
    ghet: ['sach-toan', 'vo', 'bao-thuc-an'],
    binh: 'Chú cảm ơn cháu nhé! Đi biển mà có bạn ghé thăm là vui rồi.',
    loi: {
      chao: [
        'À hú! Chào thuyền viên nhỏ! Hôm nay gió biển mát rượi, ra cầu cảng ngắm sóng nào!',
        'Ngoài khơi kia nhiều loài cá biển sặc sỡ lắm, thử dùng mồi tôm xem có gặp cá quý không!',
        'Nhìn ngọn hải đăng thẳng hướng là tàu thuyền không bao giờ sợ lạc đường đâu cháu!'
      ],
      quaThich: [
        'Khoái quá cháu ơi! Đúng món dân biển như chú mê tít luôn!',
        'Cảm ơn cháu nhiều nhé! Món này giúp chú có sức gác cầu cảng tới tận chiều tối.'
      ],
      quaGhet: [
        'Ui cha, đứng giữa gió biển phần phật thế này thì chú không giữ nổi món này đâu cháu!',
        'Chú cảm ơn nhé, nhưng món này cháu cất trên lớp hoặc mang về nông trại hợp hơn.'
      ],
      sinhNhat: [
        'Tuyệt vời! Sinh nhật giữa nắng hè biển xanh được cháu tặng quà thế này là nhất rồi!'
      ]
    },
    canh: [
      {
        tim: 1,
        khu: 'pier',
        tieuDe: 'Đón gió sớm trên cầu cảng',
        cau: [
          'Ở mũi cầu cảng lộng gió, chú Hải đang kiểm tra dây thừng buộc con thuyền gỗ bồng bềnh.',
          'Chú cho em mượn chiếc ống nhòm nhìn ra mặt biển xanh thẳm phía chân trời.',
          'Chú kể tên từng con tàu nhỏ và hướng gió theo bốn mùa trên đảo.',
          'Tiếng sóng vỗ vào trụ cầu nghe đều đặn như nhịp trống vui.'
        ]
      },
      {
        tim: 2,
        khu: 'beach',
        tieuDe: 'Nhặt vỏ ốc dọc bờ cát trắng',
        cau: [
          'Chú Hải dẫn em đi dạo dọc bãi cát bờ biển Bắc để thu gom rác trôi dạt sau cơn gió lớn.',
          'Hai chú cháu vừa làm sạch bãi biển vừa nhặt được mấy chiếc vỏ ốc xoắn màu ngọc trai.',
          'Chú bảo giữ biển sạch đẹp thì đàn cá mới thích bơi vào gần bờ sinh sống.',
          'Bãi cát trở nên tinh tươm lấp lánh dưới ánh nắng ban trưa.'
        ]
      },
      {
        tim: 3,
        khu: 'lighthouse',
        tieuDe: 'Ánh đèn trên ngọn hải đăng',
        cau: [
          'Chiều muộn, chú Hải dẫn em leo lên bậc đá dưới chân ngọn hải đăng cao vút.',
          'Từ trên cao nhìn xuống, cả vịnh biển và bến tàu hiện ra rộng mở bao la.',
          'Khi ánh đèn hải đăng bật sáng xoay vòng, chú kể những câu chuyện vượt sóng an toàn.',
          'Em cảm thấy thật tự hào khi hòn đảo nhỏ có một ngọn đèn dẫn đường vững chãi đến vậy.'
        ]
      },
      {
        tim: 4,
        khu: 'lake',
        tieuDe: 'Hội đua thuyền mùa hạ',
        cau: [
          'Sắp tới lễ hội đua thuyền, chú Hải hướng dẫn nhóm bạn trẻ cách cầm mái chèo thật đều.',
          'Chú đứng trên bờ bắt nhịp hô vang một hai để cả đội giữ đúng hướng thẳng.',
          'Em học được rằng cả đội chèo nhịp nhàng quan trọng hơn sức mạnh của một người.',
          'Tiếng cười reo trên mặt hồ làm buổi tập vui như ngày hội thật sự.'
        ]
      },
      {
        tim: 5,
        khu: 'cho-dem',
        tieuDe: 'Chiếc la bàn đồng nhỏ',
        cau: [
          'Buổi tối dạo chợ đêm, chú Hải mời em một ly nước chanh mát và lấy ra chiếc hộp nhỏ.',
          'Bên trong là chiếc la bàn đồng bỏ túi luôn chỉ đúng hướng Bắc dù đứng ở đâu.',
          'Chú tặng em để mỗi lần đi thám hiểm quanh đảo đều vững tâm tìm đường về nhà.',
          'Em cảm ơn chú Hải, người bạn lớn hào sảng của vùng biển đảo Rubik.'
        ]
      }
    ]
  },

  'hoa-si-nam': {
    ten: 'Hoạ sĩ Nam',
    vai: 'Hoạ sĩ giữa thiên nhiên',
    sinh: { mua: 'thu', ngay: 19 },
    thich: ['but-chi', 'hoa-huong-duong-sp', 'vo', 'mon-vk-trasen', 'dao-sp'],
    ghet: ['bao-thuc-an', 'moi-giun', 'ca-tuoi'],
    binh: 'Chú cảm ơn cháu nhé! Món quà có màu sắc dễ thương ghê.',
    loi: {
      chao: [
        'Chào cháu! Hôm nay bầu trời có sắc xanh đẹp quá, muốn qua vẽ một bức tranh không?',
        'Đừng sợ vẽ sai nét nha cháu, mỗi nét cọ thật lòng đều tạo nên bức tranh đẹp!',
        'Thiên nhiên quanh đảo chính là hộp màu khổng lồ miễn phí cho tụi mình đấy!'
      ],
      quaThich: [
        'Tuyệt diệu! Nhìn món này thôi là chú đã nảy ra ý tưởng cho bức tranh mới rồi!',
        'Cảm ơn cháu nhiều lắm! Món quà đẹp từ màu sắc đến tấm lòng luôn đó!'
      ],
      quaGhet: [
        'Ui chà, món này mà để cạnh bảng pha màu của chú thì hơi dễ nhầm lẫn mất cháu ơi!',
        'Chú cảm ơn nha, nhưng món này chắc để bên nông trại hoặc hồ câu sẽ hợp hơn!'
      ],
      sinhNhat: [
        'Cảm ơn cháu nhớ sinh nhật mùa thu của chú! Chú vừa vẽ thêm một ánh nắng vàng lên tranh rồi đây!'
      ]
    },
    canh: [
      {
        tim: 1,
        khu: 'art',
        tieuDe: 'Pha ba màu cơ bản thành cả cầu vồng',
        cau: [
          'Bên giá vẽ gỗ ở Góc họa sĩ, chú Nam đang trộn ba màu đỏ, vàng, xanh lam trên khay.',
          'Chú hướng dẫn em thử pha màu vàng với xanh lam để biến ra sắc xanh lá non mơn mởn.',
          'Em thích thú vẽ ngay một tán cây nhỏ bên dòng suối hiền hòa.',
          'Chú Nam treo bức vẽ đầu tay của em lên góc tường tranh đầy trân trọng.'
        ]
      },
      {
        tim: 2,
        khu: 'flowerfield',
        tieuDe: 'Ký họa cánh đồng hoa hướng dương',
        cau: [
          'Sáng sớm, chú Nam mang cuốn sổ phác thảo rủ em ra cánh đồng hoa bắt nắng.',
          'Chú dạy em nhìn khối tròn của bông hoa và đường cong mềm mại của cánh cối xay gió.',
          'Chỉ bằng vài nét bút chì nhanh, trang giấy trắng đã hiện lên cả góc đồng hoa sống động.',
          'Em tập vẽ theo và phát hiện ra mình cũng có thể lưu giữ cảnh đẹp bằng nét chì.'
        ]
      },
      {
        tim: 3,
        khu: 'dalat',
        tieuDe: 'Vẽ những mái ngói phố Đà Lạt',
        cau: [
          'Chiều thu se lạnh, hai chú cháu dạo bước qua dãy phố Đà Lạt đầy hoa dã quỳ.',
          'Chú Nam chỉ cách tô màu đổ bóng dưới mái hiên gỗ để bức tranh có chiều sâu hơn.',
          'Những ngôi nhà nhỏ xinh hiện ra ấm áp trên giấy vẽ màu nước.',
          'Người đi đường ghé xem ai cũng xuýt xoa khen hai chú cháu vẽ khéo.'
        ]
      },
      {
        tim: 4,
        khu: 'lighthouse',
        tieuDe: 'Sắc cam hoàng hôn trên biển',
        cau: [
          'Chú Nam hẹn em ra mỏm đá hải đăng đúng lúc mặt trời sắp chạm mặt biển.',
          'Chú bảo hoàng hôn chỉ đẹp rực rỡ trong vài phút nên phải quan sát thật tinh tế.',
          'Hai chú cháu nhanh tay quét những mảng màu cam, tím và vàng lấp lánh lên toan vẽ.',
          'Bức tranh hoàn thành khi ánh đèn hải đăng vừa bừng sáng rực rỡ.'
        ]
      },
      {
        tim: 5,
        khu: 'houses',
        tieuDe: 'Bức tranh tường khu nhà học sinh',
        cau: [
          'Chú Nam mời em cùng tham gia vẽ một bức tranh tường vui nhộn gần sân khu nhà ở.',
          'Em tự tin vẽ hình khối Rubik, hàng hoa tulip và đàn chim bay trên nền trời xanh.',
          'Xong việc, chú tặng em hộp bút chì màu riêng để em tiếp tục sáng tác mỗi ngày.',
          'Mỗi lần đi ngang qua bức tường rực rỡ ấy, em lại mỉm cười nhớ kỷ niệm cùng chú.'
        ]
      }
    ]
  },

  'ong-do': {
    ten: 'Ông Đồ',
    vai: 'Nghệ nhân Nhà văn hoá',
    sinh: { mua: 'xuan', ngay: 19 },
    thich: ['mon-vk-chengo', 'hoa-sen-sp', 'sach-van', 'mon-vk-trasen', 'buoi-sp'],
    ghet: ['moi-tom', 'moi-giun', 'ot-sp'],
    binh: 'Ông cảm ơn cháu nhé! Cháu thật lễ phép và hiếu thảo.',
    loi: {
      chao: [
        'Chào cháu nhỏ! Hôm nay ghé sân đình Nhà văn hóa chơi với ông nào.',
        'Nét chữ nết người — viết chậm một chút mà ngay ngắn thì lòng cũng thư thái theo cháu ạ.',
        'Tiếng trống hội và mái ngói đỏ nơi đây luôn lưu giữ bao nét đẹp quê hương.'
      ],
      quaThich: [
        'Quý hóa quá! Đúng phong vị truyền thống mà ông thích nhất luôn, cảm ơn cháu!',
        'Nhận món quà thơm thảo này của cháu, ông thấy lòng vui phơi phới như ngày hội xuân!'
      ],
      quaGhet: [
        'Ấy chà, món này không đặt lên bàn thư pháp mực tàu giấy đỏ được rồi cháu ơi.',
        'Ông cảm ơn tấm lòng của cháu, nhưng món này để ngoài ao hồ hay bếp nấu hợp hơn cháu ạ.'
      ],
      sinhNhat: [
        'Thật cảm động! Ngày xuân cháu chúc mừng sinh nhật ông thế này, ông viết tặng cháu thêm chữ An nhé!'
      ]
    },
    canh: [
      {
        tim: 1,
        khu: 'culture',
        tieuDe: 'Mực tàu giấy đỏ trước sân đình',
        cau: [
          'Dưới mái ngói đỏ Nhà văn hóa, ông Đồ đang mài mực đen bóng trên nghiên đá.',
          'Ông trải tờ giấy đỏ hoa văn vàng và cầm cây bút lông đưa nét chữ thật mềm mại.',
          'Ông viết tặng em hai chữ Học Vui với nét móc bay bổng đầy sức sống.',
          'Em nâng tờ giấy thơm mùi mực mới, ngắm mãi không chán.'
        ]
      },
      {
        tim: 2,
        khu: 'thu-vien',
        tieuDe: 'Đọc những câu ca dao xưa',
        cau: [
          'Buổi sáng yên ả, em gặp ông Đồ đang đọc lại tập ca dao tục ngữ trong thư viện.',
          'Ông giảng cho em nghe ý nghĩa câu "Một cây làm chẳng nên non" bằng giọng ấm áp.',
          'Ông bảo mỗi câu ca dao là lời dặn dò hiền hậu của ông bà cha mẹ truyền lại.',
          'Em chép lại ba câu hay nhất vào sổ tay để thi thoảng đọc cho các bạn cùng nghe.'
        ]
      },
      {
        tim: 3,
        khu: 'lotus',
        tieuDe: 'Tách trà thơm bên đầm sen',
        cau: [
          'Chiều mát, ông Đồ ngồi thưởng trà trên ghế đá cạnh đầm sen nở hồng.',
          'Ông kể chuyện ngày xưa trẻ em trong làng thường hái lá sen làm nón che nắng.',
          'Ông dạy em cách ngâm một bài thơ bốn câu thật nhịp nhàng theo tiếng gió.',
          'Giữa hương sen thanh khiết, những vần thơ vang lên nghe thật hiền hòa.'
        ]
      },
      {
        tim: 4,
        khu: 'attend',
        tieuDe: 'Nhịp trống hội truyền thống',
        cau: [
          'Chuẩn bị cho ngày hội trường, ông Đồ ra sân chỉ cho em cách đánh trống cái đúng nhịp.',
          'Tiếng tùng cheng vang dội làm cả sân trường như rộn ràng không khí lễ hội.',
          'Ông bảo tiếng trống không chỉ để vui mà còn để gọi mọi người quây quần bên nhau.',
          'Em đánh tròn trịa một hồi trống mở màn khiến ông gật gù khen ngợi.'
        ]
      },
      {
        tim: 5,
        khu: 'hall',
        tieuDe: 'Bức thư pháp kỷ niệm',
        cau: [
          'Trong ngày tổng kết ở Hội trường lớn, ông Đồ bước lên trao cho em một cuộn tranh nhỏ.',
          'Mở ra là chữ Tâm được ông viết cẩn thận kèm hình cành mai vàng thanh tao.',
          'Ông chúc em lớn lên luôn giữ được tấm lòng nhân hậu, ham học và yêu quê hương.',
          'Em cúi đầu cảm ơn ông thật lễ phép, xem món quà như báu vật của tuổi học trò.'
        ]
      }
    ]
  }
};
