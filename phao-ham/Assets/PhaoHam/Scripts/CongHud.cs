using System.Collections.Generic;
using UnityEngine;

namespace PhaoHam
{
    /// <summary>Cổng HUD trung lập: các phiên khác đẩy dữ liệu vào đây, GiaoDien tự vẽ. Không phụ thuộc GiaoDien
    /// (gọi được cả trên máy chủ không giao diện — khi đó chỉ là danh sách rỗng, không tốn gì).
    ///
    /// Kỹ năng (phiên lối chơi):
    ///   CongHud.DangKyKyNang(new CongHud.KyNang { id = "khoi", ten = "Màn khói", phim = "F",
    ///       hoiChieu = () => conLai / tong,  dangDung = () => dangBat,  bam = () => GuiDungKyNang() });
    ///   PC: phiên lối chơi tự đọc phím; HUD chỉ vẽ ô + nhãn phím. Điện thoại: HUD vẽ nút tròn và gọi bam().
    ///   Tối đa 4 ô. Hết trận / về cảng: CongHud.XoaHetKyNang().
    ///
    /// Cảnh báo sinh vật (phiên sinh vật biển):
    ///   CongHud.BaoSinhVat("Thủy quái trồi lên!", viTri, 4.2f, 2);   // mucDo 1 vàng · 2 cam · 3 đỏ; có vị trí → mũi tên mép màn hình
    ///   CongHud.BaoSinhVat("Đàn cá heo bơi qua", 2.6f, 1);           // không vị trí
    ///
    /// Hướng bị bắn (chính xác hơn ước lượng sẵn có của HUD): CongHud.BiBan(viTriTauBan);</summary>
    public static class CongHud
    {
        public class KyNang
        {
            public string id, ten, phim;
            public System.Func<float> hoiChieu;   // 0 = sẵn sàng … 1 = vừa dùng
            public System.Func<bool> dangDung;    // đang có hiệu lực (viền sáng)
            public System.Action bam;             // điện thoại bấm nút
            public Color mau = new(0.3f, 0.62f, 0.95f);
        }

        public struct CanhBao
        {
            public string tin;
            public Vector3 viTri;
            public bool coViTri;
            public float het;
            public int mucDo;
        }

        public static readonly List<KyNang> KyNangs = new();
        public static readonly List<CanhBao> CanhBaos = new();
        public static int PhienBanKyNang;              // tăng mỗi lần danh sách đổi → HUD dựng lại ô
        public static event System.Action<Vector3> KhiBiBan;
        public static event System.Action<CanhBao> KhiCoCanhBao;

        public static void DangKyKyNang(KyNang k)
        {
            if (k == null || string.IsNullOrEmpty(k.id)) return;
            XoaKyNang(k.id, false);
            if (KyNangs.Count >= 4) KyNangs.RemoveAt(0);
            KyNangs.Add(k);
            PhienBanKyNang++;
        }

        public static void XoaKyNang(string id) => XoaKyNang(id, true);

        static void XoaKyNang(string id, bool bao)
        {
            for (int i = KyNangs.Count - 1; i >= 0; i--) if (KyNangs[i].id == id) KyNangs.RemoveAt(i);
            if (bao) PhienBanKyNang++;
        }

        public static void XoaHetKyNang() { KyNangs.Clear(); PhienBanKyNang++; }

        public static void BaoSinhVat(string tin, Vector3 viTri, float giay = 4.2f, int mucDo = 1) => Them(tin, viTri, true, giay, mucDo);
        public static void BaoSinhVat(string tin, float giay = 4.2f, int mucDo = 1) => Them(tin, Vector3.zero, false, giay, mucDo);

        static void Them(string tin, Vector3 p, bool co, float giay, int mucDo)
        {
            if (Application.isBatchMode) return;
            var c = new CanhBao { tin = tin, viTri = p, coViTri = co, het = Time.time + giay, mucDo = Mathf.Clamp(mucDo, 1, 3) };
            for (int i = CanhBaos.Count - 1; i >= 0; i--) if (CanhBaos[i].tin == tin) CanhBaos.RemoveAt(i);   // cùng tin thì làm mới
            CanhBaos.Add(c);
            if (CanhBaos.Count > 3) CanhBaos.RemoveAt(0);
            KhiCoCanhBao?.Invoke(c);
        }

        public static void BiBan(Vector3 tu) { if (!Application.isBatchMode) KhiBiBan?.Invoke(tu); }

        /// <summary>Về cảng: dọn hết.</summary>
        public static void Don() { XoaHetKyNang(); CanhBaos.Clear(); }
    }
}
