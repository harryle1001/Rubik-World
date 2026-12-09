using Unity.Collections;
using Unity.Netcode;
using UnityEngine;

namespace PhaoHam
{
    /// <summary>Cổng TRẬN trung lập (phiên lối chơi → giao diện): luồng trận và bảng thành tích cuối trận.
    /// Không phụ thuộc GiaoDien; GiaoDien chỉ đọc / nghe sự kiện rồi tự vẽ.
    ///
    ///   CongTran.KhiCoSuKien += (loai, tin) => …     // đếm ngược 3-2-1, KHAI HỎA, còn 60 s, vùng bị chiếm, hồi sinh…
    ///   CongTran.KhiCoKetQua += () => VeBang(CongTran.KetQua, CongTran.ChiSoMVP, CongTran.DoiThang, CongTran.LyDo);
    ///   CongTran.MoTaCheDo(cheDo)                     // một dòng mô tả luật cho màn đếm ngược
    ///
    /// Song song, các tin quan trọng cũng được đẩy qua CongHud.BaoSinhVat nên HUD hiện có đã thấy ngay.</summary>
    public static class CongTran
    {
        public enum SuKien : byte { DemNguoc = 0, BatDau = 1, ConGiay = 2, VungBiChiem = 3, HoiSinhSau = 4, DaHoiSinh = 5, KetThuc = 6, BoTran = 7 }

        /// <summary>Một dòng bảng thành tích.</summary>
        public struct Dong : INetworkSerializable
        {
            public FixedString64Bytes ten;
            public byte doi, lop, co;          // co: 1 bot · 2 MVP · 4 bỏ trận · 8 còn sống cuối trận
            public float satThuong, chiem, phatHien, dongDoi;
            public ushort ha, hoTro, chim;
            public int diem, xp;

            public bool LaBot => (co & 1) != 0;
            public bool LaMVP => (co & 2) != 0;
            public bool BoTran => (co & 4) != 0;
            public bool ConSong => (co & 8) != 0;

            public void NetworkSerialize<T>(BufferSerializer<T> s) where T : IReaderWriter
            {
                s.SerializeValue(ref ten); s.SerializeValue(ref doi); s.SerializeValue(ref lop); s.SerializeValue(ref co);
                s.SerializeValue(ref satThuong); s.SerializeValue(ref chiem); s.SerializeValue(ref phatHien); s.SerializeValue(ref dongDoi);
                s.SerializeValue(ref ha); s.SerializeValue(ref hoTro); s.SerializeValue(ref chim);
                s.SerializeValue(ref diem); s.SerializeValue(ref xp);
            }
        }

        /// <summary>Gói cả bảng để gửi một RPC (tự ghi số dòng — không phụ thuộc hỗ trợ mảng của NGO).</summary>
        public struct Bang : INetworkSerializable
        {
            public Dong[] dong;
            public void NetworkSerialize<T>(BufferSerializer<T> s) where T : IReaderWriter
            {
                int n = dong?.Length ?? 0;
                s.SerializeValue(ref n);
                n = Mathf.Clamp(n, 0, 26);
                if (s.IsReader) dong = new Dong[n];
                for (int i = 0; i < n; i++) dong[i].NetworkSerialize(s);
            }
        }

        public static Dong[] KetQua = System.Array.Empty<Dong>();
        public static int ChiSoMVP = -1;
        public static sbyte DoiThang = -1;
        public static string LyDo = "";
        public static int PhienBan;                       // tăng mỗi lần có kết quả mới

        public static event System.Action KhiCoKetQua;
        public static event System.Action<SuKien, string> KhiCoSuKien;

        public static string MoTaCheDo(int cheDo) => cheDo == 1
            ? "Chiếm 3 vùng — giữ vùng để ghi điểm, đủ 1000 điểm thắng · mỗi tàu hồi sinh 1 lần"
            : "Hạm đội — đánh chìm cả hạm đội địch hoặc chiếm vòng giữa · không hồi sinh";

        internal static void NhanKetQua(Dong[] ds, sbyte thang, string lyDo)
        {
            KetQua = ds ?? System.Array.Empty<Dong>();
            DoiThang = thang; LyDo = lyDo ?? "";
            ChiSoMVP = -1;
            for (int i = 0; i < KetQua.Length; i++) if (KetQua[i].LaMVP) ChiSoMVP = i;
            PhienBan++;
            if (ChiSoMVP >= 0) CongHud.BaoSinhVat($"MVP: {KetQua[ChiSoMVP].ten} · {KetQua[ChiSoMVP].diem:N0} điểm", 6.854f, 2);
            KhiCoKetQua?.Invoke();
        }

        internal static void NhanSuKien(SuKien loai, string tin, int mucDo)
        {
            if (!string.IsNullOrEmpty(tin)) CongHud.BaoSinhVat(tin, loai == SuKien.DemNguoc ? 0.9f : 2.618f, mucDo);
            KhiCoSuKien?.Invoke(loai, tin);
        }

        /// <summary>Về cảng: dọn kết quả cũ.</summary>
        public static void Don() { KetQua = System.Array.Empty<Dong>(); ChiSoMVP = -1; DoiThang = -1; LyDo = ""; }
    }
}
