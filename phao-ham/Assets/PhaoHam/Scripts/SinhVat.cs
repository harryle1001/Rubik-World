using System;
using System.Collections.Generic;
using Unity.Netcode;
using UnityEngine;
using UnityEngine.Rendering;

namespace PhaoHam
{
    /// <summary>Tin về sinh vật biển cho HUD (phiên giao diện tự vẽ).</summary>
    public struct ThongBaoSinhVat
    {
        public string tin;          // câu tiếng Việt sẵn để hiện
        public LoaiSinhVat loai;
        public byte mucDo;          // 0 cảnh đẹp · 1 chú ý · 2 nguy hiểm
        public Vector3 viTri;
        public bool tauToi;         // liên quan tàu của người chơi này
    }

    /// <summary>Sinh vật biển: thông số (theo φ), sự kiện HUD, tham số thử, âm thanh tổng hợp, rung camera.
    /// Gameplay (megalodon, cá mập cắn) do máy chủ quyết định trong SinhVatMang; cảnh vật (cá heo, cá voi…) chỉ vẽ ở máy khách.</summary>
    public static class SinhVat
    {
        // ───────────── tỉ lệ & sát thương (mọi số theo φ = 1,61803)
        /// <summary>Megalodon xuất hiện ở 1 trên 42 trận (≈ 2,4%).</summary>
        public const float TiLeMegalodon = 1f / 42f;
        /// <summary>Chỉ khi trận đã kéo dài: từ 38,2% đến 61,8% thời gian trận (618 s → giây 236…382).</summary>
        public const float SomNhat = 0.382f, MuonNhat = 0.618f;
        /// <summary>Một cú cắn megalodon = 23,6% máu tối đa (φ⁻³): Cá Heo 1.605 · Cá Voi 3.965 · Rùa Biển 9.912.</summary>
        public const float CanMegalodon = 0.236f;
        /// <summary>Sinh vật không bao giờ tự đánh chìm tàu: giữ lại ít nhất 9% máu (φ⁻⁵). Lửa thì vẫn có thể.</summary>
        public const float MauGiuLai = 0.09f;
        /// <summary>Megalodon gây cháy với xác suất 61,8%; cắn tối đa 3 lần (mỗi lần cách ~11 s lượn vây).</summary>
        public const float ChayMegalodon = 0.618f;
        public const int SoLanCanToiDa = 3;
        /// <summary>Bắn trúng tổng 16.800 sát thương (= máu Cá Voi) thì megalodon bỏ chạy sớm.</summary>
        public const float MauMegalodon = 16800f;
        /// <summary>Cá mập: mỗi 11 s, tàu dưới 23,6% máu có 9% (φ⁻⁵) bị cắn; mất 5,6% máu (φ⁻⁶), cháy 23,6%.</summary>
        public const float ChuKyCaMap = 11f, NguongCaMap = 0.236f, TiLeCaMap = 0.09f, CanCaMap = 0.056f, ChayCaMap = 0.236f;
        public const float MauCaMap = 1618f;

        // ───────────── tham số dòng lệnh (thử): -megalodon [giây] · -camap · -khongsinhvat
        public static bool EpMegalodon, EpCaMap, TatCanh;
        public static float GiayEpMegalodon = 26;

        /// <summary>HUD đăng ký sự kiện này để hiện cảnh báo/tin. Bắn ở mọi máy có hình (không bắn ở máy chủ riêng).</summary>
        public static event Action<ThongBaoSinhVat> KhiXuatHien;

        static readonly Dictionary<string, float> lanBaoCuoi = new();

        public static void Bao(string tin, LoaiSinhVat loai, byte mucDo, Vector3 viTri, bool tauToi, string khoa = null, float nghi = 0)
        {
            if (Application.isBatchMode) return;
            if (khoa != null)
            {
                if (lanBaoCuoi.TryGetValue(khoa, out float t) && Time.time - t < nghi) return;
                lanBaoCuoi[khoa] = Time.time;
            }
            Debug.Log($"[PH] sinh vật: {tin}");
            var tb = new ThongBaoSinhVat { tin = tin, loai = loai, mucDo = mucDo, viTri = viTri, tauToi = tauToi };
            if (KhiXuatHien != null) KhiXuatHien(tb);
            else if (mucDo >= 1)   // chưa ai vẽ riêng → cảnh báo trên HUD chung (có mũi tên mép màn hình khi biết vị trí)
            {
                int md = Mathf.Clamp(mucDo, 1, 3);
                if (viTri != Vector3.zero) CongHud.BaoSinhVat(tin, viTri, 4.2f, md); else CongHud.BaoSinhVat(tin, 4.2f, md);
            }
        }

        static string Arg(string ten)
        {
            var a = Environment.GetCommandLineArgs();
            for (int i = 0; i < a.Length; i++)
                if (a[i] == ten) return i + 1 < a.Length && !a[i + 1].StartsWith("-") ? a[i + 1] : "";
            return null;
        }

        static GameObject prefabMang;
        public static GameObject PrefabMang => prefabMang;

        /// <summary>Gọi từ Mang.Awake: đăng ký prefab mạng (megalodon / cá mập tấn công).</summary>
        public static void DangKyMang(NetworkManager nm)
        {
            prefabMang = Resources.Load<GameObject>("SinhVat/SinhVatMang");
            if (prefabMang == null) { Debug.LogWarning("[PH] thiếu prefab SinhVat/SinhVatMang — chạy Pháo Hạm/Dựng lại; tạm tắt megalodon"); return; }
            nm.AddNetworkPrefab(prefabMang);
        }

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void KhoiDong()
        {
            if (Arg("-megalodon") is string m)
            {
                EpMegalodon = true;
                if (float.TryParse(m, System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out float g)) GiayEpMegalodon = Mathf.Max(1, g);
            }
            EpCaMap = Arg("-camap") != null;
            TatCanh = Arg("-khongsinhvat") != null;
            var go = new GameObject("SinhVat");
            UnityEngine.Object.DontDestroyOnLoad(go);
            go.AddComponent<SinhVatQuanLy>();
            if (!Application.isBatchMode)
            {
                RenderPipelineManager.beginCameraRendering += TruocKhiVe;
                RenderPipelineManager.endCameraRendering += SauKhiVe;
            }
            Debug.Log($"[PH] sinh vật biển sẵn sàng{(EpMegalodon ? $" · ép megalodon sau {GiayEpMegalodon:F0} s" : "")}{(EpCaMap ? " · ép cá mập cắn" : "")}{(TatCanh ? " · tắt cảnh" : "")}");
        }

        // ───────────── rung camera (chỉ lúc vẽ, không đụng logic camera của DieuKhien)
        static float rung, hetRung;
        static Vector3 lechRung;
        static Camera camRung;

        /// <summary>Rung camera với cường độ `m` (mét) trong `giay` giây (lấy mức lớn nhất nếu đang rung).</summary>
        public static void Rung(float m, float giay)
        {
            if (Time.time < hetRung && rung > m) return;
            rung = m; hetRung = Time.time + giay;
        }

        static void TruocKhiVe(ScriptableRenderContext ctx, Camera c)
        {
            if (c != Camera.main || Time.time >= hetRung) return;
            float k = rung * Mathf.Clamp01((hetRung - Time.time) / 0.618f);
            float t = Time.time * 26;
            lechRung = new Vector3(Mathf.PerlinNoise(t, 0.3f) - 0.5f, Mathf.PerlinNoise(0.7f, t) - 0.5f, 0) * 2 * k;
            camRung = c;
            c.transform.position += c.transform.rotation * lechRung;
        }

        static void SauKhiVe(ScriptableRenderContext ctx, Camera c)
        {
            if (c != camRung || camRung == null) return;
            c.transform.position -= c.transform.rotation * lechRung;
            camRung = null;
        }

        // ───────────── âm thanh tổng hợp riêng (âm trầm megalodon, cắn, phun nước, tiếng cá heo)
        static readonly Dictionary<string, AudioClip> clips = new();
        static AudioSource[] nguon;
        static int luot;

        static AudioClip Clip(string ten)
        {
            if (clips.TryGetValue(ten, out var c)) return c;
            int sr = 22050;
            float giay = ten switch { "tram" => 3.4f, "can" => 0.9f, "phun" => 1.6f, "keu" => 0.42f, _ => 1 };
            int n = (int)(giay * sr);
            var d = new float[n];
            var r = new System.Random(ten.GetHashCode());
            float lp = 0, max = 0.001f;
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)sr, x;
                float nh = (float)(r.NextDouble() * 2 - 1);
                switch (ten)
                {
                    case "tram":   // âm trầm 32–42 Hz to dần rồi tắt — như tim đập dưới đáy biển
                        float env = Mathf.Sin(Mathf.PI * t / giay);
                        x = (Mathf.Sin(2 * Mathf.PI * (32 + 4.2f * t) * t) + 0.42f * Mathf.Sin(2 * Mathf.PI * 52 * t) + 0.26f * nh) * env
                            * (0.618f + 0.382f * Mathf.Sin(2 * Mathf.PI * 1.618f * t));
                        lp += 0.06f * (x - lp); x = lp; break;
                    case "can":    // cú đớp: tiếng gỗ vỡ + rắc
                        x = nh * Mathf.Exp(-t * 6.8f) + Mathf.Sin(2 * Mathf.PI * 68 * t) * Mathf.Exp(-t * 4.2f) * 1.6f
                            + (t > 0.11f ? nh * Mathf.Exp(-(t - 0.11f) * 26) : 0);
                        lp += 0.26f * (x - lp); x = lp; break;
                    case "phun":   // cá voi phun nước: tiếng xì
                        x = nh * Mathf.Sin(Mathf.PI * Mathf.Min(t / giay * 1.618f, 1)) * Mathf.Exp(-t * 1.618f);
                        lp += 0.42f * (x - lp); x = x - lp * 0.618f; break;
                    default:       // "keu": cá heo kêu líu lo
                        x = Mathf.Sin(2 * Mathf.PI * (2600 + 1600 * Mathf.Sin(2 * Mathf.PI * 26 * t)) * t) * Mathf.Sin(Mathf.PI * t / giay) * 0.618f; break;
                }
                d[i] = x; max = Mathf.Max(max, Mathf.Abs(x));
            }
            for (int i = 0; i < n; i++) d[i] = d[i] / max * 0.89f;
            c = AudioClip.Create("SinhVat_" + ten, n, 1, sr, false);
            c.SetData(d, 0);
            clips[ten] = c;
            return c;
        }

        /// <summary>Phát âm thanh sinh vật tại p. `khong2D` = 0..1 (1 = nghe như ở ngay bên tai, dùng cho âm trầm cảnh báo).</summary>
        public static void Phat(string ten, Vector3 p, float to = 1, float khong2D = 0)
        {
            if (Application.isBatchMode) return;
            if (nguon == null || nguon[0] == null)
            {
                var goc = new GameObject("AmThanhSinhVat");
                UnityEngine.Object.DontDestroyOnLoad(goc);
                nguon = new AudioSource[5];
                for (int i = 0; i < nguon.Length; i++)
                {
                    var g = new GameObject("Nguon" + i); g.transform.SetParent(goc.transform);
                    var a = g.AddComponent<AudioSource>();
                    a.playOnAwake = false; a.maxDistance = 2618; a.minDistance = 68;
                    a.rolloffMode = AudioRolloffMode.Logarithmic; a.dopplerLevel = 0;
                    nguon[i] = a;
                }
            }
            var s = nguon[luot = (luot + 1) % nguon.Length];
            s.transform.position = p;
            s.clip = Clip(ten);
            s.spatialBlend = 0.86f * (1 - khong2D);
            s.volume = AmThanh.AmLuong * Mathf.Clamp01(to);
            s.pitch = UnityEngine.Random.Range(0.94f, 1.06f);
            s.Play();
        }

        public static void LamNong() { foreach (var t in new[] { "tram", "can", "phun", "keu" }) Clip(t); }
    }
}
