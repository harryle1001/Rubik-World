using System.Collections;
using UnityEngine;

namespace PhaoHam
{
    /// <summary>Điểm khởi động. Tham số dòng lệnh (để chạy máy chủ riêng / thử tự động):
    ///   -server            máy chủ riêng không người chơi (dùng kèm -batchmode -nographics)
    ///   -autohost          vào thẳng "Chơi với máy"      -autojoin &lt;ip&gt;   vào phòng
    ///   -bots &lt;n&gt;         số tàu mỗi đội (mặc định 3)   -demnguoc &lt;giây&gt;
    ///   -lop &lt;0|1|2&gt;  -ten &lt;tên&gt;  -mokhoa  -tulai (máy chủ lái hộ, để thử)
    ///   -chup &lt;file.png&gt; -chupsau &lt;giây&gt;   chụp 3 ảnh màn hình cách nhau 6,8 s
    ///   -thoatsau &lt;giây&gt;</summary>
    public class Game : MonoBehaviour
    {
        public static Game I;
        public HoSo HoSo;
        public static bool LaDienThoai;
        bool tuLai, dangVe;

        void Awake()
        {
            I = this;
            // điện thoại (hoặc -dienthoai để thử trên PC): điều khiển cảm ứng; chất lượng/FPS/âm lượng do CaiDat quyết
            // (mặc định điện thoại = Vừa · khóa 60 FPS, PC = Cao · VSync; người chơi đổi trong menu Cài đặt)
            LaDienThoai = Application.isMobilePlatform || Arg("-dienthoai") != null;
            DieuKhien.CamUng = LaDienThoai || Arg("-camung") != null;
            if (Application.isBatchMode) { QualitySettings.vSyncCount = 0; Application.targetFrameRate = 50; }
            else { CaiDat.Tai(); CaiDat.ApDung(); AmThanh.ChuanBi(); }
            HoSo = HoSo.Tai();
        }

        // ── đo hiệu năng: FPS trung bình mỗi 5 giây + khung chậm nhất (ghi log, HUD hiện FPS)
        public static float FPS;
        int demKhung; float tgDo, khungCham;
        void Update()
        {
            demKhung++; tgDo += Time.unscaledDeltaTime; khungCham = Mathf.Max(khungCham, Time.unscaledDeltaTime);
            if (tgDo >= 5)
            {
                FPS = demKhung / tgDo;
                if (!Application.isBatchMode)
                    Debug.Log($"[PH] FPS {FPS:F0} · khung chậm nhất {khungCham * 1000:F0} ms · tàu {ShipNet.TatCa.Count} · {Screen.width}x{Screen.height} · chất lượng {QualitySettings.names[QualitySettings.GetQualityLevel()]}");
                demKhung = 0; tgDo = 0; khungCham = 0;
            }
        }

        internal static string Arg(string ten)
        {
            var a = System.Environment.GetCommandLineArgs();
            for (int i = 0; i < a.Length; i++)
                if (a[i] == ten) return i + 1 < a.Length && !a[i + 1].StartsWith("-") ? a[i + 1] : "";
            return null;
        }

        void Start()
        {
            if (Arg("-bots") is string b && int.TryParse(b, out int nb)) Mang.SoTauMoiDoi = Mathf.Clamp(nb, 1, 6);
            if (Arg("-demnguoc") is string d && float.TryParse(d, out float dn)) Mang.DemNguoc = dn;
            if (Arg("-mokhoa") != null) HoSo.MoKhoaHet = true;
            if (Arg("-thoigiantran") is string tg && float.TryParse(tg, out float tgs)) TranDau.ThoiGianTran = tgs;
            if (Arg("-lop") is string l && int.TryParse(l, out int lp)) HoSo.lop = Mathf.Clamp(lp, 0, 2);
            if (Arg("-ten") is string t && t.Length > 0) HoSo.ten = t;
            tuLai = Arg("-tulai") != null;

            GetComponent<TheGioi>().Dung();
            if (!Application.isBatchMode)
            {
                CaiDat.ApDung();   // áp lại sau TheGioi.Dung (nó đặt bóng mặt trời mặc định)
                gameObject.AddComponent<NhacNen>();
                GetComponent<GiaoDien>().Dung();
                // Shader.WarmupAllShaders() bỏ: thỉnh thoảng làm player văng (URP 17); HieuUng.LamNong bên dưới làm nóng đúng thứ cần
                var c = Camera.main;
                if (c) HieuUng.LamNong(c.transform.position + c.transform.forward * 80);
            }

            if (Arg("-server") != null) { Debug.Log("[PH] máy chủ riêng: " + Mang.I.MayChuRieng()); }
            else if (Arg("-autohost") != null) ChoiVoiMay();
            else if (Arg("-autojoin") is string ip) VaoPhong(string.IsNullOrEmpty(ip) ? "127.0.0.1" : ip);
            if (Arg("-chup") is string f && f.Length > 0) StartCoroutine(Chup(f, float.TryParse(Arg("-chupsau"), out float cs) ? cs : 20));
            if (Arg("-thoatsau") is string q && float.TryParse(q, out float qs)) StartCoroutine(Thoat(qs));
        }

        ThongTinNguoiChoi ThongTin() => new ThongTinNguoiChoi
        {
            ten = HoSo.ten, lop = HoSo.lop, goi = BangTau.GoiCap(HoSo.Cap(HoSo.lop)), tuLai = tuLai
        };

        public void ChoiVoiMay()
        {
            if (DieuKhien.I) DieuKhien.I.tuDongXem = tuLai;
            if (Mang.I.ChoiVoiMay(ThongTin())) { dangVe = false; GiaoDien.I?.HienTran("Chơi với máy"); }
            else GiaoDien.I?.ThongBao("Không mở được trận (cổng 7777 đang bận?)");
        }

        public void TaoPhong()
        {
            if (Mang.I.TaoPhong(ThongTin())) { dangVe = false; GiaoDien.I?.HienTran($"Phòng đang mở · bạn bè gõ IP: {Mang.DiaChiMay()} (cổng {Mang.Cong})"); }
            else GiaoDien.I?.ThongBao("Không mở được phòng (cổng 7777 đang bận?)");
        }

        public void VaoPhong(string ip)
        {
            if (DieuKhien.I) DieuKhien.I.tuDongXem = tuLai;
            if (Mang.I.VaoPhong(ThongTin(), ip)) { dangVe = false; GiaoDien.I?.HienTran("Đã vào phòng " + ip); }
        }

        public void VeCang()
        {
            if (dangVe) return;
            dangVe = true;
            Mang.I.Thoat();
            QuanLyDan.I.XoaHet();
            ShipNet.CuaToi = null;
            GiaoDien.I?.HienMenu();
        }

        IEnumerator Chup(string tep, float sau)
        {
            yield return new WaitForSeconds(sau);
            if (Arg("-xemdao") != null) { yield return XemDao(tep); yield break; }
            for (int i = 0; i < 3; i++)
            {
                string f = tep.Replace(".png", $"_{i}.png");
                ScreenCapture.CaptureScreenshot(f);
                Debug.Log("[PH] chụp " + f);
                yield return new WaitForSeconds(6.8f);
            }
        }

        /// <summary>-xemdao: chụp một đảo mỗi kiểu (góc 3/4 từ phía giữa bản đồ) + vòng chiếm, ẩn giao diện.</summary>
        IEnumerator XemDao(string tep)
        {
            var cv = GameObject.Find("Canvas"); if (cv) cv.SetActive(false);
            var tg = TheGioi.I; var da = new System.Collections.Generic.HashSet<TheGioi.KieuDao>(); int n = 0;
            void Ep(Vector3 mat, Vector3 nhin) => DieuKhien.EpCam(mat, Quaternion.LookRotation(nhin - mat));
            for (int i = 0; i < tg.daos.Count; i++)
            {
                var k = tg.kieuDaos[i];
                if (!da.Add(k)) continue;
                var (tam, r) = tg.daos[i];
                Vector3 ve = (-tam).normalized;
                foreach (float lech in new[] { 0f, 0.618f })
                {
                    Vector3 h = Quaternion.Euler(0, lech * 57.3f, 0) * ve;
                    Ep(tam + h * r * 1.9f + Vector3.up * r * 0.38f, tam + Vector3.up * r * 0.16f);
                    yield return new WaitForSeconds(1.6f);
                    ScreenCapture.CaptureScreenshot(tep.Replace(".png", $"_{n++}_{k}.png"));
                    yield return new WaitForSeconds(0.4f);
                }
            }
            // bầu trời: nhìn về phía mặt trời, ngẩng 16° (xem ảnh trời Flow + mặt trời vẽ có trùng hướng đèn)
            var den = RenderSettings.sun;
            Vector3 hs = den ? -den.transform.forward : Vector3.forward; hs.y = 0; hs = hs.sqrMagnitude > 1e-4f ? hs.normalized : Vector3.forward;
            Ep(new Vector3(0, 26, 0), new Vector3(0, 26, 0) + hs + Vector3.up * 0.29f);
            yield return new WaitForSeconds(1.6f);
            ScreenCapture.CaptureScreenshot(tep.Replace(".png", $"_{n++}_Troi.png"));
            yield return new WaitForSeconds(0.4f);
            Ep(new Vector3(0, 68, -TranDau.BanKinhChiem * 1.618f), Vector3.zero);
            yield return new WaitForSeconds(1.6f);
            ScreenCapture.CaptureScreenshot(tep.Replace(".png", $"_{n++}_VongChiem.png"));
            yield return new WaitForSeconds(0.4f);
            Application.Quit();
        }

        IEnumerator Thoat(float sau)
        {
            yield return new WaitForSeconds(sau);
            Debug.Log("[PH] thoát theo lịch");
            Mang.I.Thoat();
            yield return null;
            Application.Quit();
        }
    }
}
