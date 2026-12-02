using System;
using UnityEngine;

namespace PhaoHam
{
    /// <summary>Tỉ lệ vàng — mọi con số trong game suy ra từ đây.</summary>
    public static class Phi
    {
        public const float V = 1.61803f;
        public static float Mu(float n) => Mathf.Pow(V, n);
    }

    /// <summary>Xích (đạn thứ ba): ít sát thương, xé buồm → làm chậm. Có giới hạn số viên mỗi trận.</summary>
    public enum LoaiDan : byte { XuyenGiap = 0, NoManh = 1, Xich = 2 }

    public enum KieuTrung : byte { Xuyen, XuyenQua, KhongXuyen, NayDan, NoManh, NoManhNho, Dao }

    [Serializable]
    public class ThongSo
    {
        public string ten, model, vaiTro;
        public float L, B, fb;
        public float hp, tocDo, giaToc, quay, xoayThap, napDan, vDan;
        public float satThuongAP, satThuongHE, xuyenAP, xuyenHE, tamBan, tan;
        public float giapMan, giapBoong, giapMui, chayHE, coDan;
        public int soNong, soXich;
        public ThongSo Sao() => (ThongSo)MemberwiseClone();
    }

    public static class BangTau
    {
        public const float G = 26f;            // trọng lực game (≈ 9,81·φ²) → đạn bay vòng cung rõ
        public const float NuaBanDo = 1309f;   // bản đồ 2618 m
        public const int CapToiDa = 5;

        // BẢNG CÂN BẰNG — mỗi bậc lớp (Cá Heo → Cá Voi → Rùa Biển) nhân theo φ:
        //   máu, sát thương/phát, xuyên giáp ×φ²   (tàu to chịu đòn gấp φ² nhưng mỗi phát cũng đau gấp φ²)
        //   thời gian nạp, tản đạn, cháy (HE)  ×φ    → sát thương/giây mỗi khẩu chỉ tăng ×φ: tàu nhỏ không bị "một loạt chết"
        //   tầm bắn ×√φ, tốc độ ×1/√φ, bẻ lái & xoay pháo ×1/φ → tàu nhỏ đổi tầm lấy cơ động
        //   số pháo mỗi mạn 3/4/5, đạn xích 5/8/13 (Fibonacci ≈ φ)
        // Giáp mạn 16/110/288: AP Cá Heo (68) không thủng mạn Rùa → buộc dùng nổ mảnh/xích, đúng vai "đốt tàu lớn".
        public static readonly ThongSo[] Lop =
        {
            new ThongSo { ten = "Cá Heo", model = "Tau_KhuTruc", vaiTro = "Thuyền nhẹ: nhanh, xoay gắt, nạp nhanh. Dùng đạn nổ đốt tàu lớn, khói để thoát.",
                L = 26, B = 8.19f, fb = 2.98f, hp = 6800, tocDo = 16, giaToc = 2.6f, quay = 10, xoayThap = 26, napDan = 4.2f, vDan = 260,
                satThuongAP = 560, satThuongHE = 350, xuyenAP = 68, xuyenHE = 16, tamBan = 1272, tan = 42,
                giapMan = 16, giapBoong = 10, giapMui = 10, chayHE = 0.068f, coDan = 0.62f, soNong = 1, soXich = 5 },
            new ThongSo { ten = "Cá Voi", model = "Tau_TuanDuong", vaiTro = "Thuyền buồm: cân bằng. Định vị địch cho cả đội, tự sửa nhanh.",
                L = 42, B = 13.23f, fb = 4.82f, hp = 17800, tocDo = 12.6f, giaToc = 1.6f, quay = 6.18f, xoayThap = 16, napDan = 6.8f, vDan = 300,
                satThuongAP = 1466, satThuongHE = 916, xuyenAP = 178, xuyenHE = 26, tamBan = 1618, tan = 68,
                giapMan = 110, giapBoong = 26, giapMui = 16, chayHE = 0.11f, coDan = 1f, soNong = 1, soXich = 8 },
            new ThongSo { ten = "Rùa Biển", model = "Tau_ThietGiap", vaiTro = "Chiến hạm: chậm, trâu. Giáp tạm để chịu đòn, bắn chụm để kết liễu.",
                L = 68, B = 21.43f, fb = 7.8f, hp = 46600, tocDo = 9.9f, giaToc = 1.0f, quay = 3.82f, xoayThap = 10, napDan = 11, vDan = 360,
                satThuongAP = 3838, satThuongHE = 2399, xuyenAP = 466, xuyenHE = 68, tamBan = 2058, tan = 110,
                giapMan = 288, giapBoong = 68, giapMui = 26, chayHE = 0.178f, coDan = 1.62f, soNong = 1, soXich = 13 },
        };

        // Mở khóa bằng kinh nghiệm — không thể mua.
        public static readonly int[] XpMoKhoa = { 0, 2618, 6854 };

        public static readonly string[] TenNhanh = { "Pháo", "Đạn", "Máy", "Giáp", "Lái" };
        public static readonly string[] MoTaNhanh =
        {
            "−4,2% thời gian nạp / cấp", "+4,2% sát thương / cấp", "+2,6% tốc độ / cấp", "+4,2% máu / cấp", "+6,8% bẻ lái & xoay tháp / cấp"
        };

        /// <summary>Giá cấp kế tiếp tăng theo φ: 100, 162, 262, 424, 685.</summary>
        public static int GiaCap(int capHienTai) => Mathf.RoundToInt(100 * Phi.Mu(capHienTai));

        public static int Cap(int goi, int nhanh) => Mathf.Clamp((goi >> (nhanh * 3)) & 7, 0, CapToiDa);

        public static int GoiCap(int[] cap)
        {
            int g = 0;
            for (int i = 0; i < 5; i++) g |= Mathf.Clamp(cap[i], 0, CapToiDa) << (i * 3);
            return g;
        }

        /// <summary>Nâng cấp nhỏ (tối đa ~21%): kỹ năng vẫn quyết định, không phải cày.</summary>
        public static ThongSo ApDung(int lop, int goi)
        {
            var s = Lop[Mathf.Clamp(lop, 0, Lop.Length - 1)].Sao();
            s.napDan *= 1 - 0.042f * Cap(goi, 0);
            s.satThuongAP *= 1 + 0.042f * Cap(goi, 1);
            s.satThuongHE *= 1 + 0.042f * Cap(goi, 1);
            s.tocDo *= 1 + 0.026f * Cap(goi, 2);
            s.giaToc *= 1 + 0.026f * Cap(goi, 2);
            s.hp *= 1 + 0.042f * Cap(goi, 3);
            s.quay *= 1 + 0.068f * Cap(goi, 4);
            s.xoayThap *= 1 + 0.068f * Cap(goi, 4);
            return s;
        }
    }

    /// <summary>Hồ sơ người chơi lưu trên máy (bản online thật sẽ chuyển lên máy chủ).</summary>
    [Serializable]
    public class HoSo
    {
        public string ten = "Thuyền trưởng";
        public int xp, xpTong, lop;
        public int[] cap0 = new int[5], cap1 = new int[5], cap2 = new int[5];
        public static bool MoKhoaHet;
        const string Khoa = "PhaoHam.HoSo";

        public int[] Cap(int l) => l == 0 ? cap0 : l == 1 ? cap1 : cap2;
        public bool DaMo(int l) => MoKhoaHet || xpTong >= BangTau.XpMoKhoa[l];

        public static HoSo Tai()
        {
            HoSo h = null;
            try { var j = PlayerPrefs.GetString(Khoa, ""); if (!string.IsNullOrEmpty(j)) h = JsonUtility.FromJson<HoSo>(j); }
            catch (Exception e) { Debug.LogWarning("[PH] hồ sơ hỏng: " + e.Message); }
            h ??= new HoSo();
            if (h.cap0 == null || h.cap0.Length != 5) h.cap0 = new int[5];
            if (h.cap1 == null || h.cap1.Length != 5) h.cap1 = new int[5];
            if (h.cap2 == null || h.cap2.Length != 5) h.cap2 = new int[5];
            if (!h.DaMo(h.lop)) h.lop = 0;
            return h;
        }

        public void Luu() { PlayerPrefs.SetString(Khoa, JsonUtility.ToJson(this)); PlayerPrefs.Save(); }

        public bool NangCap(int l, int nhanh)
        {
            var c = Cap(l);
            if (c[nhanh] >= BangTau.CapToiDa) return false;
            int gia = BangTau.GiaCap(c[nhanh]);
            if (xp < gia) return false;
            xp -= gia; c[nhanh]++; Luu();
            return true;
        }

        public void CongXp(int x) { xp += x; xpTong += x; Luu(); }
    }

    public static class DanDao
    {
        /// <summary>Góc ngóc (độ) để đạn vận tốc v rơi đúng điểm đích. false nếu ngoài tầm.</summary>
        public static bool Goc(Vector3 tu, Vector3 den, float v, out float goc)
        {
            Vector3 d3 = den - tu;
            float h = d3.y; d3.y = 0;
            float d = Mathf.Max(d3.magnitude, 0.01f);
            float g = BangTau.G, v2 = v * v;
            float disc = v2 * v2 - g * (g * d * d + 2 * h * v2);
            if (disc < 0) { goc = 45; return false; }
            goc = Mathf.Atan((v2 - Mathf.Sqrt(disc)) / (g * d)) * Mathf.Rad2Deg;
            return true;
        }

        public static float ThoiGianBay(float d, float goc, float v) => d / Mathf.Max(v * Mathf.Cos(goc * Mathf.Deg2Rad), 1);
    }

    public struct ThongTinNguoiChoi
    {
        public string ten; public int lop, goi; public bool tuLai;

        public byte[] DongGoi() => System.Text.Encoding.UTF8.GetBytes($"{ten}\n{lop}\n{goi}\n{(tuLai ? 1 : 0)}");

        public static ThongTinNguoiChoi MoGoi(byte[] b)
        {
            var t = new ThongTinNguoiChoi { ten = "Thuyền trưởng" };
            try
            {
                var p = System.Text.Encoding.UTF8.GetString(b ?? Array.Empty<byte>()).Split('\n');
                if (p.Length >= 4)
                {
                    t.ten = p[0].Length > 18 ? p[0].Substring(0, 18) : p[0];
                    t.lop = Mathf.Clamp(int.Parse(p[1]), 0, 2);
                    t.goi = int.Parse(p[2]) & 0x7FFF;
                    t.tuLai = p[3] == "1";
                }
            }
            catch (Exception) { }
            if (string.IsNullOrWhiteSpace(t.ten)) t.ten = "Thuyền trưởng";
            return t;
        }
    }
}
