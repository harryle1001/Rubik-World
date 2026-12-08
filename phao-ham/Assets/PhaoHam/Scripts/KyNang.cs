using UnityEngine;

namespace PhaoHam
{
    /// <summary>Hành động rời rạc người chơi gửi lên máy chủ (ngoài DauVao liên tục).</summary>
    public enum HanhDong : byte { KyNang1 = 0, KyNang2 = 1, DoiCheDoBan = 2, NapXich = 3 }

    /// <summary>Chế độ bắn: cả mạn (mọi khẩu sẵn sàng cùng nổ) hoặc so le (từng khẩu cách nhau, tản hẹp hơn).</summary>
    public enum CheDoBan : byte { CaMan = 0, SoLe = 1 }

    /// <summary>Bộ phận hỏng (cờ bit, đồng bộ qua ShipNet.hong). Thân = máu chính (hp).</summary>
    [System.Flags]
    public enum BoPhan : byte { Khong = 0, BanhLai = 1, May = 2, KhoDan = 4, Thung = 8 }

    public enum MaKyNang : byte { TangToc, ManKhoi, DinhVi, SuaNhanh, GiapTam, BanChum }

    public class KyNang
    {
        public MaKyNang ma;
        public string ten, moTa;
        public float hoi, keoDai;   // giây — dãy φ: 6,8 · 11 · 16 · 26 · 42 · 68
    }

    /// <summary>Kỹ năng chủ động, luật hư hại bộ phận và luật thưởng — mọi con số theo φ.</summary>
    public static class LuatChoi
    {
        // ───── kỹ năng: mỗi lớp 2 kỹ năng (phím F / G)
        public static readonly KyNang[][] KyNangLop =
        {
            new[] {
                new KyNang { ma = MaKyNang.TangToc, ten = "Tăng tốc", hoi = 42, keoDai = 6.8f, moTa = "Tốc độ ×1,38, bẻ lái ×1,24 trong 6,8 s." },
                new KyNang { ma = MaKyNang.ManKhoi, ten = "Màn khói", hoi = 68, keoDai = 16, moTa = "Thả khói bán kính 110 m trong 16 s: địch bắn vào khói tản ×2,6, không thấy tàu trong khói từ xa." },
            },
            new[] {
                new KyNang { ma = MaKyNang.DinhVi, ten = "Định vị", hoi = 42, keoDai = 11, moTa = "Đánh dấu mọi tàu địch trong 1,6× tầm bắn suốt 11 s: cả đội bắn chúng tản ×0,62, lộ cả trong khói." },
                new KyNang { ma = MaKyNang.SuaNhanh, ten = "Sửa nhanh", hoi = 68, keoDai = 0, moTa = "Sửa mọi bộ phận + hồi lại phần máu có thể hồi (tối đa 16% máu mỗi lần)." },
            },
            new[] {
                new KyNang { ma = MaKyNang.GiapTam, ten = "Giáp tạm", hoi = 42, keoDai = 6.8f, moTa = "Nhận sát thương ×0,62 trong 6,8 s." },
                new KyNang { ma = MaKyNang.BanChum, ten = "Bắn chụm", hoi = 42, keoDai = 11, moTa = "Tản đạn ×0,62 và không nở khi quay, trong 11 s." },
            },
        };

        public static KyNang Lay(int lop, int k) => KyNangLop[Mathf.Clamp(lop, 0, 2)][Mathf.Clamp(k, 0, 1)];

        // ───── kỹ năng: hệ số
        public const float TangTocToc = 1.382f, TangTocLai = 1.236f;
        public const float BanKinhKhoi = 110, KhoiTan = 2.618f, KhoiLoRa = 260;   // trong 260 m vẫn nhìn thấy tàu trong khói
        public const float DinhViTam = 1.618f, DinhViTan = 0.618f;
        public const float GiapTamHeSo = 0.618f, BanChumTan = 0.618f;
        public const float SuaNhanhToiDa = 0.162f;

        // ───── cách bắn
        public const float TanMin = 0.618f, TanMax = 1.618f;   // hệ số tản: giữ ngắm ổn định co về 0,618 · quay gắt nở tới 1,618
        public const float TanCoLai = 1.618f;                   // hằng số thời gian co (giây)
        public const float TanGiat = 0.236f;                    // mỗi lần nổ pháo nở thêm
        public const float SoLeCach = 0.236f, SoLeTan = 0.786f; // so le: mỗi khẩu cách 0,236 s, tản ×1/√φ
        public const float XichSatThuong = 0.382f, XichBuom = 4.236f, XichCham = 0.786f, XichChamGiay = 6.8f;

        // ───── bộ phận (phần trăm máu tối đa của tàu)
        public const float MauBanhLai = 0.162f, MauMay = 0.236f;
        public const float KetLaiGiay = 11, MayHongGiay = 16, MayHongToc = 0.618f;
        public const float ThungTiLe = 0.236f, ThungGiay = 26, ThungMauGiay = 0.0042f, ThungToc = 0.854f;
        public const float ChayGiay = 26, ChayMauGiay = 0.0031f;
        public const float KhoDanTiLe = 0.0162f, KhoDanNo = 0.382f;   // hiếm (1,6% mỗi phát xuyên vào giữa thân, thấp) — nổ mất 38% máu
        public const float HoiSuaChua = 68;                           // E: sửa chữa (dập lửa, bịt thủng, sửa lái/máy)
        public const float HoiDuocTiLe = 0.382f, HoiToiDaTran = 0.382f; // 38% sát thương đạn thành "máu có thể hồi"; cả trận hồi tối đa 38% máu

        // ───── luật trận
        public const float HoiSinhSau = 11, KhienHoiSinh = 2.618f;   // hồi sinh sau 11 s, được bảo vệ 2,6 s
        public const float PhanBanDongDoi = 0.1f;   // bắn đồng đội quá 10% máu của chính mình → từ đó sát thương phản lại bản thân
        public const float DiemThangVung = 1000, DiemMoiVung = 1.618f, DiemHaTau = 110;

        /// <summary>Kinh nghiệm theo đóng góp. Không âm quá: tối thiểu 26.</summary>
        public static int TinhXp(float satThuong, int ha, int hoTro, float chiem, float phatHien, float dongDoi, int haDongDoi, bool thang)
            => Mathf.Max(26, Mathf.RoundToInt(100 + DiemDongGop(satThuong, ha, hoTro, chiem, phatHien, dongDoi, haDongDoi) + (thang ? 420 : 0)));

        /// <summary>Điểm trận (hiện bảng điểm) = phần đóng góp của kinh nghiệm.</summary>
        public static float DiemDongGop(float satThuong, int ha, int hoTro, float chiem, float phatHien, float dongDoi, int haDongDoi)
            => satThuong / 26f + ha * 260 + hoTro * 110 + chiem * 2.618f + phatHien / 42f - dongDoi / 13f - haDongDoi * 420;
    }
}
