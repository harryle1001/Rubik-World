using System.Collections.Generic;
using System.Text;
using UnityEngine;

namespace PhaoHam
{
    /// <summary>Tự kiểm tra trong game (máy có Unity chạy hàng loạt, không cần người):
    ///   PhaoHam.exe -batchmode -nographics -server -tuthu 5 [-tocdothu 4.236] [-chedo 1] [-tuthulog duong/dan.txt]
    /// Chạy N trận bot-đấu-bot liên tiếp, mỗi trận ghi tóm tắt "[PH-TUTHU] …", đếm lỗi (Error/Exception/Assert)
    /// và kiểm tra bất biến (máu trong [0, tối đa], vị trí hữu hạn & trong bản đồ, thống kê không âm…).
    /// Xong thì thoát với mã 0 (sạch) hoặc 1 (có lỗi) để kịch bản hàng loạt đọc được.</summary>
    public static class TuThu
    {
        public static bool Bat;
        public static int SoTran = 3, TranDaXong;
        public static int SoLoi, SoCanhBao, SoViPham;
        public static int SoPhat, SoTrung, SoNayXuyen, SoKyNang, SoHoiSinh, SoKhoDan, SoKetDao;
        static string duongLog;
        static readonly List<string> loiDau = new();
        static readonly StringBuilder tong = new();
        static float nhipKiem;

        public static void DocThamSo()
        {
            var a = System.Environment.GetCommandLineArgs();
            for (int i = 0; i < a.Length; i++)
            {
                string tiep = i + 1 < a.Length ? a[i + 1] : "";
                if (a[i] == "-tuthu") { Bat = true; if (int.TryParse(tiep, out int n)) SoTran = Mathf.Clamp(n, 1, 1000); }
                else if (a[i] == "-tocdothu" && float.TryParse(tiep, System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out float k))
                    Time.timeScale = Mathf.Clamp(k, 0.1f, 10f);
                else if (a[i] == "-tuthulog") duongLog = tiep;
            }
            if (!Bat) return;
            Application.logMessageReceived -= NhanLog;
            Application.logMessageReceived += NhanLog;
            Ghi($"[PH-TUTHU] BẮT ĐẦU: {SoTran} trận, tốc độ ×{Time.timeScale:F2}");
        }

        static void NhanLog(string tin, string vet, LogType loai)
        {
            if (loai == LogType.Warning) { SoCanhBao++; return; }
            if (loai != LogType.Error && loai != LogType.Exception && loai != LogType.Assert) return;
            if (tin.StartsWith("[PH-TUTHU]")) return;
            SoLoi++;
            if (loiDau.Count < 26)
            {
                string dong = tin.Length > 300 ? tin.Substring(0, 300) : tin;
                if (!loiDau.Contains(dong)) loiDau.Add(dong + (string.IsNullOrEmpty(vet) ? "" : " @ " + vet.Split('\n')[0]));
            }
        }

        static void Ghi(string s)
        {
            Debug.Log(s);
            tong.AppendLine(s);
        }

        /// <summary>Gọi từ máy chủ mỗi khung trong lúc đánh: kiểm tra bất biến (mỗi 0,618 s).</summary>
        public static void KiemTra(float dt)
        {
            if (!Bat || (nhipKiem -= dt) > 0) return;
            nhipKiem = 0.618f;
            foreach (var s in ShipNet.TatCa)
            {
                if (s == null || s.S == null) { ViPham("tàu null / thiếu thông số trong danh sách"); continue; }
                float hp = s.hp.Value;
                if (float.IsNaN(hp) || hp < -0.01f || hp > s.S.hp * 1.001f) ViPham($"{s.ten.Value}: máu {hp} ngoài [0, {s.S.hp}]");
                Vector3 p = s.transform.position;
                if (!float.IsFinite(p.x) || !float.IsFinite(p.z)) ViPham($"{s.ten.Value}: vị trí không hữu hạn");
                else if (Mathf.Abs(p.x) > BangTau.NuaBanDo + 1 || Mathf.Abs(p.z) > BangTau.NuaBanDo + 1) ViPham($"{s.ten.Value}: ra ngoài bản đồ {p}");
                if (s.chim.Value && hp > 0.5f) ViPham($"{s.ten.Value}: đã chìm nhưng còn máu {hp}");
                if (!float.IsFinite(s.doTan.Value) || s.doTan.Value < LuatChoi.TanMin - 0.01f || s.doTan.Value > LuatChoi.TanMax + 0.01f)
                    ViPham($"{s.ten.Value}: hệ số tản {s.doTan.Value} ngoài giới hạn");
            }
        }

        static void ViPham(string s)
        {
            SoViPham++;
            if (SoViPham <= 26) Debug.LogWarning("[PH-TUTHU] VI PHẠM: " + s);
        }

        /// <summary>Gọi khi một trận kết thúc (máy chủ). Trả về true nếu đã đủ số trận → nên thoát.</summary>
        public static bool XongTran(int cheDo, sbyte thang, string lyDo, float giay, CongTran.Dong[] bang)
        {
            if (!Bat) return false;
            TranDaXong++;
            var sb = new StringBuilder();
            sb.Append($"[PH-TUTHU] TRẬN {TranDaXong}/{SoTran} · {CongTran.MoTaCheDo(cheDo).Split('—')[0].Trim()} · đội {(thang == 0 ? "Xanh" : "Đỏ")} thắng · {lyDo} · {giay:F0} s");
            sb.Append($" · phát {SoPhat}, trúng {SoTrung} ({(SoPhat > 0 ? 100f * SoTrung / SoPhat : 0):F0}%), nảy/không xuyên {SoNayXuyen}, kỹ năng {SoKyNang}, hồi sinh {SoHoiSinh}, kho đạn nổ {SoKhoDan}, bot kẹt đảo {SoKetDao}");
            Ghi(sb.ToString());
            foreach (var d in bang)
                Ghi($"[PH-TUTHU]   {(d.doi == 0 ? "Xanh" : "Đỏ ")} {BangTau.Lop[Mathf.Clamp(d.lop, 0, 2)].ten,-9} {d.ten.ToString(),-20} điểm {d.diem,6} · ST {d.satThuong,7:F0} · hạ {d.ha} · hỗ trợ {d.hoTro} · chiếm {d.chiem:F0} · phát hiện {d.phatHien:F0} · chìm {d.chim}{(d.LaMVP ? " · MVP" : "")}{(d.dongDoi > 0 ? $" · BẮN ĐỒNG ĐỘI {d.dongDoi:F0}" : "")}");
            SoPhat = SoTrung = SoNayXuyen = SoKyNang = SoHoiSinh = SoKhoDan = SoKetDao = 0;
            if (TranDaXong < SoTran) return false;

            Ghi($"[PH-TUTHU] KẾT THÚC: {TranDaXong} trận · lỗi {SoLoi} · vi phạm bất biến {SoViPham} · cảnh báo {SoCanhBao}");
            foreach (var l in loiDau) Ghi("[PH-TUTHU]   LỖI: " + l);
            Ghi(SoLoi == 0 && SoViPham == 0 ? "[PH-TUTHU] KẾT QUẢ: SẠCH" : "[PH-TUTHU] KẾT QUẢ: CÓ LỖI");
            if (!string.IsNullOrEmpty(duongLog))
            {
                try { System.IO.File.WriteAllText(duongLog, tong.ToString(), Encoding.UTF8); }
                catch (System.Exception e) { Debug.LogWarning("[PH-TUTHU] không ghi được log: " + e.Message); }
            }
            return true;
        }

        public static int MaThoat => SoLoi == 0 && SoViPham == 0 ? 0 : 1;
    }
}
