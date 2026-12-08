using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace PhaoHam
{
    public enum MucChatLuong { Thap = 0, Vua = 1, Cao = 2, Sieu = 3 }

    /// <summary>Cài đặt người chơi (lưu PlayerPrefs). Mặc định tự chọn theo máy: điện thoại = Vừa · 60 FPS, PC = Cao · VSync.
    /// Các phiên khác chỉ ĐỌC: DoNhayChuot/DoNhayCamUng/DaoTrucY (điều khiển), MatDoHieuUng/TamHieuUngNho (hiệu ứng),
    /// MatDoSinhVat (sinh vật biển). Muốn biết khi đổi thì nghe sự kiện KhiDoi.</summary>
    public static class CaiDat
    {
        public static MucChatLuong ChatLuong = MucChatLuong.Cao;
        public static int GioiHanFps;                 // 30 / 60 / 120 / 0 = không giới hạn
        public static bool VSync = true;
        public static float AmNhac = 0.618f, AmHieuUng = 0.854f;
        public static float DoNhayChuot = 1, DoNhayCamUng = 1;   // nhân vào độ nhạy gốc (0,382 … 2,618)
        public static bool DaoTrucY;

        // suy ra từ mức chất lượng
        public static float MatDoHieuUng = 1, MatDoSinhVat = 1;
        public static float TamHieuUngNho = 1100;     // hiệu ứng nhỏ (tia lửa, cột nước nhỏ) xa hơn mức này thì nên bỏ qua

        public static event System.Action KhiDoi;

        public static readonly string[] TenChatLuong = { "Thấp", "Vừa", "Cao", "Siêu" };
        public static readonly int[] MucFps = { 30, 60, 120, 0 };
        const string K = "PhaoHam.CaiDat.";

        public static void MacDinh()
        {
            bool dt = Game.LaDienThoai;
            ChatLuong = dt ? MucChatLuong.Vua : MucChatLuong.Cao;
            GioiHanFps = dt ? 60 : 0; VSync = !dt;
            AmNhac = 0.618f; AmHieuUng = 0.854f;
            DoNhayChuot = 1; DoNhayCamUng = 1; DaoTrucY = false;
        }

        public static void Tai()
        {
            MacDinh();
            if (!PlayerPrefs.HasKey(K + "ChatLuong")) return;   // lần đầu: giữ mặc định theo máy
            ChatLuong = (MucChatLuong)Mathf.Clamp(PlayerPrefs.GetInt(K + "ChatLuong", (int)ChatLuong), 0, 3);
            GioiHanFps = PlayerPrefs.GetInt(K + "Fps", GioiHanFps);
            VSync = PlayerPrefs.GetInt(K + "VSync", VSync ? 1 : 0) == 1;
            AmNhac = PlayerPrefs.GetFloat(K + "AmNhac", AmNhac);
            AmHieuUng = PlayerPrefs.GetFloat(K + "AmHieuUng", AmHieuUng);
            DoNhayChuot = PlayerPrefs.GetFloat(K + "DoNhayChuot", DoNhayChuot);
            DoNhayCamUng = PlayerPrefs.GetFloat(K + "DoNhayCamUng", DoNhayCamUng);
            DaoTrucY = PlayerPrefs.GetInt(K + "DaoTrucY", 0) == 1;
        }

        public static void Luu()
        {
            PlayerPrefs.SetInt(K + "ChatLuong", (int)ChatLuong);
            PlayerPrefs.SetInt(K + "Fps", GioiHanFps);
            PlayerPrefs.SetInt(K + "VSync", VSync ? 1 : 0);
            PlayerPrefs.SetFloat(K + "AmNhac", AmNhac);
            PlayerPrefs.SetFloat(K + "AmHieuUng", AmHieuUng);
            PlayerPrefs.SetFloat(K + "DoNhayChuot", DoNhayChuot);
            PlayerPrefs.SetFloat(K + "DoNhayCamUng", DoNhayCamUng);
            PlayerPrefs.SetInt(K + "DaoTrucY", DaoTrucY ? 1 : 0);
            PlayerPrefs.Save();
        }

        /// <summary>Hiệu ứng nhỏ ở điểm p có nên bỏ qua không (xa camera hơn TamHieuUngNho × cỡ). Không cấp phát.</summary>
        public static bool NenBoQua(Vector3 p, float co = 1)
        {
            var c = Camera.main;
            if (c == null) return false;
            float tam = TamHieuUngNho * Mathf.Max(co, 0.382f);
            return (c.transform.position - p).sqrMagnitude > tam * tam;
        }

        // giá trị gốc của URP asset — trong Editor trả lại khi thoát để không làm bẩn asset
        static readonly Dictionary<UniversalRenderPipelineAsset, (float s, float b, int c, int m, bool h)> goc = new();
        static bool daDangKyThoat;
        static int mucDaDat = -1;

        public static void ApDung()
        {
            if (Application.isBatchMode) return;
            bool dt = Game.LaDienThoai;
            int q = (int)ChatLuong;

            // 1) mức Quality của dự án: Thấp/Vừa → "Mobile", Cao/Siêu → "PC" (nếu có)
            int lv = TimMuc(q <= 1 ? "mobile" : "pc");
            if (lv < 0) lv = TimMuc(q <= 1 ? "low" : "high");
            if (lv >= 0 && lv != mucDaDat) { QualitySettings.SetQualityLevel(lv, true); mucDaDat = lv; }

            // 2) URP: tỉ lệ vẽ, bóng, MSAA, HDR — số theo φ
            float[] tiLe = dt ? new[] { 0.618f, 0.786f, 0.854f, 1f } : new[] { 0.786f, 0.854f, 1f, 1f };
            float[] bong = { 0, 262, 424, 686 };
            int[] tang = { 1, 1, 2, 4 }, msaa = { 1, 1, 2, 4 };
            if (GraphicsSettings.currentRenderPipeline is UniversalRenderPipelineAsset u)
            {
                if (!goc.ContainsKey(u)) goc[u] = (u.renderScale, u.shadowDistance, u.shadowCascadeCount, u.msaaSampleCount, u.supportsHDR);
                u.renderScale = tiLe[q];
                u.shadowDistance = Mathf.Max(bong[q], 0.01f);
                u.shadowCascadeCount = tang[q];
                u.msaaSampleCount = msaa[q];
                u.supportsHDR = q >= 2 && !dt;
#if UNITY_EDITOR
                if (!daDangKyThoat) { daDangKyThoat = true; Application.quitting += KhoiPhucAsset; }
#endif
            }
            var nang = RenderSettings.sun != null ? RenderSettings.sun : Object.FindFirstObjectByType<Light>();
            if (nang != null) nang.shadows = q == 0 ? LightShadows.None : q == 1 ? LightShadows.Hard : LightShadows.Soft;

            // 3) hậu kỳ (Volume "HauKy") chỉ bật từ mức Vừa
            var cam = Camera.main;
            if (cam != null)
            {
                var ucd = cam.GetComponent<UniversalAdditionalCameraData>();
                if (ucd != null) ucd.renderPostProcessing = q >= 1;
            }

            // 4) mật độ hiệu ứng / sinh vật, tầm hiệu ứng nhỏ
            float[] md = { 0.382f, 0.618f, 1f, 1f };
            float[] tam = { 424, 686, 1100, 1780 };
            MatDoHieuUng = md[q]; MatDoSinhVat = md[q]; TamHieuUngNho = tam[q];
            HieuUng.SoHatToiDa = Mathf.Max(6, Mathf.RoundToInt((dt ? 16 : 26) * md[q] * (q == 3 ? 1.618f : 1)));

            // 5) khung hình: điện thoại không có VSync → khóa bằng targetFrameRate (mặc định 60)
            if (!dt && VSync) { QualitySettings.vSyncCount = 1; Application.targetFrameRate = -1; }
            else
            {
                QualitySettings.vSyncCount = 0;
                int f = GioiHanFps;
                if (f <= 0) f = dt ? Mathf.Max(60, Mathf.RoundToInt((float)Screen.currentResolution.refreshRateRatio.value)) : -1;
                Application.targetFrameRate = f;
            }
            if (dt) Screen.sleepTimeout = SleepTimeout.NeverSleep;

            // 6) âm thanh
            AmThanh.AmLuong = AmHieuUng;
            NhacNen.I?.CapNhatAmLuong();

            KhiDoi?.Invoke();
        }

        static int TimMuc(string chua)
        {
            var ns = QualitySettings.names;
            for (int i = 0; i < ns.Length; i++) if (ns[i].ToLowerInvariant().Contains(chua)) return i;
            return -1;
        }

#if UNITY_EDITOR
        static void KhoiPhucAsset()
        {
            foreach (var kv in goc)
            {
                if (kv.Key == null) continue;
                kv.Key.renderScale = kv.Value.s; kv.Key.shadowDistance = kv.Value.b; kv.Key.shadowCascadeCount = kv.Value.c;
                kv.Key.msaaSampleCount = kv.Value.m; kv.Key.supportsHDR = kv.Value.h;
            }
        }
#endif
    }
}
