using System.Collections.Generic;
using UnityEngine;

namespace PhaoHam
{
    /// <summary>Hiệu ứng hạt dựng bằng mã: lửa nòng, cột nước, nổ, tia lửa nảy đạn, cháy, bụi đảo.</summary>
    public static class HieuUng
    {
        static readonly Dictionary<string, Material> cache = new();

        public static Material VatLieu(string ten)
        {
            if (!cache.TryGetValue(ten, out var m) || m == null)
            {
                m = Resources.Load<Material>("VatLieu/" + ten);
                if (m == null) Debug.LogError("[PH] thiếu vật liệu " + ten);
                cache[ten] = m;
            }
            return m;
        }

        public static Gradient DoiMau(Color a, Color b)
        {
            var g = new Gradient();
            g.SetKeys(new[] { new GradientColorKey(a, 0), new GradientColorKey(b, 1) },
                      new[] { new GradientAlphaKey(a.a, 0), new GradientAlphaKey(b.a, 1) });
            return g;
        }

        // bể tái sử dụng: mỗi loại hiệu ứng (khóa) giữ sẵn các hệ hạt đã dựng, xong thì tự tắt (stopAction = Disable)
        static readonly Dictionary<string, List<ParticleSystem>> be = new();
        public static int SoHatToiDa = 26;   // điện thoại hạ xuống

        static ParticleSystem Hat(Vector3 pos, Vector3 huong, string vl, int so, float song, float v0, float v1,
                                  float co0, float co1, Color c0, Color c1, float trongLuc, float goc, float banKinh,
                                  float lon = 1.618f, Transform cha = null, float tuHuy = 6.8f, string khoa = null)
        {
            Quaternion q = Quaternion.LookRotation(huong == Vector3.zero ? Vector3.up : huong);
            if (khoa != null) khoa += "_" + co1.ToString("F1");   // mỗi cỡ (lớp tàu) một bể riêng
            if (khoa != null && be.TryGetValue(khoa, out var ds))
            {
                foreach (var cu in ds)
                    if (cu != null && !cu.gameObject.activeSelf)
                    {
                        cu.transform.SetPositionAndRotation(pos, q);
                        cu.gameObject.SetActive(true); cu.Play(true);
                        return cu;
                    }
                if (ds.Count >= 16) return null;   // quá nhiều cùng lúc: bỏ bớt, không tạo thêm
            }
            so = Mathf.Min(so, SoHatToiDa);
            var go = new GameObject("HieuUng");
            if (cha != null) { go.transform.SetParent(cha, false); go.transform.localPosition = pos; }
            else go.transform.position = pos;
            go.transform.rotation = q;
            var ps = go.AddComponent<ParticleSystem>();
            ps.Stop(true, ParticleSystemStopBehavior.StopEmittingAndClear);
            var mn = ps.main;
            mn.duration = 1; mn.loop = cha != null && tuHuy <= 0;
            mn.startLifetime = new ParticleSystem.MinMaxCurve(song * 0.618f, song);
            mn.startSpeed = new ParticleSystem.MinMaxCurve(v0, v1);
            mn.startSize = new ParticleSystem.MinMaxCurve(co0, co1);
            mn.startColor = c0;
            mn.gravityModifier = trongLuc;
            mn.simulationSpace = ParticleSystemSimulationSpace.World;
            mn.maxParticles = Mathf.Max(so * 4, 64);
            mn.startRotation = new ParticleSystem.MinMaxCurve(0, Mathf.PI * 2);
            var em = ps.emission;
            if (mn.loop) em.rateOverTime = so;
            else { em.rateOverTime = 0; em.SetBursts(new[] { new ParticleSystem.Burst(0, (short)so) }); }
            var sh = ps.shape;
            sh.shapeType = ParticleSystemShapeType.Cone; sh.angle = goc; sh.radius = banKinh;
            var col = ps.colorOverLifetime; col.enabled = true; col.color = new ParticleSystem.MinMaxGradient(DoiMau(c0, c1));
            var sz = ps.sizeOverLifetime; sz.enabled = true;
            sz.size = new ParticleSystem.MinMaxCurve(1, AnimationCurve.EaseInOut(0, 0.618f, 1, lon));
            var r = go.GetComponent<ParticleSystemRenderer>();
            r.sharedMaterial = VatLieu(vl);
            r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            ps.Play();
            if (khoa != null)
            {
                mn.stopAction = ParticleSystemStopAction.Disable;
                if (!be.TryGetValue(khoa, out var dsMoi)) be[khoa] = dsMoi = new List<ParticleSystem>();
                dsMoi.Add(ps);
            }
            else if (tuHuy > 0) Object.Destroy(go, tuHuy);
            return ps;
        }

        /// <summary>Làm nóng: dựng sẵn mọi hiệu ứng (mọi cỡ tàu) + âm thanh ngay ở menu để GPU biên dịch shader
        /// và bể hạt có sẵn — trong trận không còn khựng lần đầu gặp hiệu ứng.</summary>
        public static void LamNong(Vector3 p)
        {
            if (Application.isBatchMode) return;
            foreach (float co in new[] { 0.62f, 1f, 1.62f })
            {
                LuaNong(p, Vector3.forward, co); CotNuoc(p, co);
                foreach (var k in new[] { KieuTrung.Xuyen, KieuTrung.NoManhNho, KieuTrung.NayDan, KieuTrung.Dao }) Trung(p, k, co);
            }
            foreach (float L in new[] { 26f, 42f, 68f }) NoTo(p, L);
            foreach (var ten in new[] { "ban", "nuoc", "trung", "nay", "no", "song" }) AmThanh.Lay(ten);
        }

        public static void LuaNong(Vector3 p, Vector3 huong, float co)
        {
            if (Application.isBatchMode) return;
            Hat(p, huong, "HatCong", 14, 0.16f, 16 * co, 42 * co, 1.6f * co, 2.6f * co, new Color(1, 0.86f, 0.42f, 1), new Color(1, 0.4f, 0.1f, 0), 0, 16, 0.1f, khoa: "LuaNong1");
            Hat(p, huong, "HatMo", 10, 2.6f, 2 * co, 6.8f * co, 2.6f * co, 4.2f * co, new Color(1, 1, 1, 0.68f), new Color(0.9f, 0.9f, 0.9f, 0), -0.05f, 26, 0.2f, 2.6f, khoa: "LuaNong2");
        }

        public static void CotNuoc(Vector3 p, float co)
        {
            if (Application.isBatchMode) return;
            float k = Mathf.Sqrt(co);
            Hat(p, Vector3.up, "HatMo", 26, 1.6f, 10 * k, 26 * k, 1.0f * co, 2.6f * co, new Color(1, 1, 1, 0.9f), new Color(0.85f, 0.95f, 1, 0), 1.6f, 10, 0.3f * co, khoa: "CotNuoc1");
            Hat(p + Vector3.up * 0.2f, Vector3.up, "HatMo", 16, 1.0f, 4 * k, 10 * k, 0.6f * co, 1.6f * co, new Color(0.9f, 0.98f, 1, 0.8f), new Color(1, 1, 1, 0), 1.0f, 68, 0.6f * co, khoa: "CotNuoc2");
        }

        public static void Trung(Vector3 p, KieuTrung k, float co)
        {
            if (Application.isBatchMode) return;
            switch (k)
            {
                case KieuTrung.Xuyen:
                case KieuTrung.NoManh:
                    Hat(p, Vector3.up, "HatCong", 26, 0.42f, 6 * co, 16 * co, 2 * co, 4.2f * co, new Color(1, 0.8f, 0.3f, 1), new Color(1, 0.3f, 0.05f, 0), 0, 90, 0.5f, khoa: "Trung1");
                    Hat(p, Vector3.up, "HatMo", 14, 3.2f, 2 * co, 6 * co, 3 * co, 5 * co, new Color(0.35f, 0.33f, 0.32f, 0.7f), new Color(0.5f, 0.5f, 0.5f, 0), -0.1f, 42, 0.5f, 2.6f, khoa: "Trung2");
                    break;
                case KieuTrung.NoManhNho:
                case KieuTrung.XuyenQua:
                    Hat(p, Vector3.up, "HatCong", 12, 0.3f, 4 * co, 10 * co, 1.2f * co, 2.2f * co, new Color(1, 0.75f, 0.3f, 1), new Color(1, 0.3f, 0.05f, 0), 0, 90, 0.3f, khoa: "Trung3");
                    break;
                case KieuTrung.NayDan:
                case KieuTrung.KhongXuyen:
                    Hat(p, Vector3.up, "HatCong", 16, 0.42f, 16 * co, 32 * co, 0.3f * co, 0.6f * co, new Color(1, 1, 0.7f, 1), new Color(1, 0.6f, 0.2f, 0), 1.6f, 68, 0.2f, khoa: "Trung4");
                    break;
                case KieuTrung.Dao:
                    Hat(p, Vector3.up, "HatMo", 16, 2.0f, 4 * co, 10 * co, 2 * co, 4 * co, new Color(0.72f, 0.6f, 0.42f, 0.8f), new Color(0.8f, 0.7f, 0.55f, 0), 0.6f, 42, 0.5f, khoa: "Trung5");
                    break;
            }
        }

        public static void NoTo(Vector3 p, float L)
        {
            Hat(p, Vector3.up, "HatCong", 68, 0.68f, 10, 26, L * 0.1f, L * 0.2f, new Color(1, 0.85f, 0.4f, 1), new Color(1, 0.25f, 0.05f, 0), 0, 90, L * 0.1f, khoa: "NoTo1");
            Hat(p, Vector3.up, "HatMo", 26, 6.8f, 4, 10, L * 0.16f, L * 0.26f, new Color(0.25f, 0.24f, 0.24f, 0.8f), new Color(0.6f, 0.6f, 0.6f, 0), -0.05f, 26, L * 0.1f, 2.6f, null, 11, khoa: "NoTo2");
            CotNuoc(p - Vector3.up * p.y, L / 26f * 1.6f);
        }

        /// <summary>Lửa cháy trên tàu (lặp, gắn vào tàu). Trả về hệ hạt lửa; khói là con của nó.</summary>
        public static ParticleSystem TaoLua(Transform tau, Vector3 cucBo, float B)
        {
            var lua = Hat(cucBo, Vector3.up, "HatCong", 26, 0.8f, 3, 6, B * 0.16f, B * 0.3f, new Color(1, 0.62f, 0.15f, 1), new Color(1, 0.2f, 0.05f, 0), -0.2f, 16, B * 0.15f, 1.0f, tau, 0);
            var khoi = Hat(cucBo + Vector3.up * B * 0.3f, Vector3.up, "HatMo", 10, 4.2f, 4, 8, B * 0.3f, B * 0.5f, new Color(0.2f, 0.2f, 0.2f, 0.6f), new Color(0.5f, 0.5f, 0.5f, 0), -0.1f, 10, B * 0.1f, 2.6f, tau, 0);
            khoi.transform.SetParent(lua.transform, true);
            return lua;
        }
    }

    /// <summary>Âm thanh tổng hợp bằng mã (không cần file): pháo, nước, trúng, nảy, nổ, sóng biển.</summary>
    public static class AmThanh
    {
        static readonly Dictionary<string, AudioClip> clips = new();
        public static float AmLuong = 0.8f;

        static AudioClip Tao(string ten, float giay, System.Func<float, System.Random, float> f, bool lap = false)
        {
            int sr = 44100, n = (int)(giay * sr);
            var d = new float[n]; var rnd = new System.Random(ten.GetHashCode());
            float lp = 0;
            for (int i = 0; i < n; i++) d[i] = f(i / (float)sr, rnd);
            // lọc thông thấp một cực cho êm
            float a = ten == "nay" ? 1f : 0.18f;
            for (int i = 0; i < n; i++) { lp += a * (d[i] - lp); d[i] = lp; }
            float max = 0.001f; foreach (var x in d) max = Mathf.Max(max, Mathf.Abs(x));
            for (int i = 0; i < n; i++) d[i] = d[i] / max * 0.89f;
            if (lap) { int m = sr / 10; for (int i = 0; i < m; i++) { float w = i / (float)m; d[i] = d[i] * w + d[n - m + i] * (1 - w); } }
            var c = AudioClip.Create(ten, n, 1, sr, false);
            c.SetData(d, 0);
            return c;
        }

        static float Nhieu(System.Random r) => (float)(r.NextDouble() * 2 - 1);

        public static AudioClip Lay(string ten)
        {
            if (clips.TryGetValue(ten, out var c)) return c;
            c = ten switch
            {
                "ban" => Tao(ten, 1.6f, (t, r) => Nhieu(r) * Mathf.Exp(-t * 5) + Mathf.Sin(2 * Mathf.PI * 46 * t) * Mathf.Exp(-t * 3.2f) * 1.6f),
                "nuoc" => Tao(ten, 1.2f, (t, r) => Nhieu(r) * Mathf.Exp(-t * 2.6f) * (1 - Mathf.Exp(-t * 42))),
                "trung" => Tao(ten, 0.9f, (t, r) => Nhieu(r) * Mathf.Exp(-t * 7) + (Mathf.Sin(2 * Mathf.PI * 260 * t) + 0.6f * Mathf.Sin(2 * Mathf.PI * 680 * t)) * Mathf.Exp(-t * 5) * 0.6f),
                "nay" => Tao(ten, 0.5f, (t, r) => Mathf.Sin(2 * Mathf.PI * (1100 - 600 * t) * t) * Mathf.Exp(-t * 6) * 0.6f + Nhieu(r) * Mathf.Exp(-t * 26) * 0.3f),
                "no" => Tao(ten, 2.6f, (t, r) => Nhieu(r) * Mathf.Exp(-t * 1.6f) + Mathf.Sin(2 * Mathf.PI * 32 * t) * Mathf.Exp(-t * 1.2f)),
                "song" => Tao(ten, 6.8f, (t, r) => Nhieu(r) * (0.5f + 0.5f * Mathf.Sin(2 * Mathf.PI * t / 3.4f)) * 0.5f, true),
                _ => null
            };
            clips[ten] = c;
            return c;
        }

        // 16 nguồn phát dùng xoay vòng (không tạo/xóa GameObject mỗi tiếng nổ)
        static AudioSource[] nguon;
        static int luot;
        static readonly Dictionary<string, float> lanCuoi = new();

        public static void Phat(string ten, Vector3 p, float co)
        {
            if (Application.isBatchMode) return;
            var c = Lay(ten);
            if (c == null) return;
            // cùng một tiếng trong 40 ms thì gộp (loạt pháo nhiều nòng)
            if (lanCuoi.TryGetValue(ten, out float t) && Time.unscaledTime - t < 0.04f) return;
            lanCuoi[ten] = Time.unscaledTime;
            if (nguon == null || nguon[0] == null)
            {
                var goc = new GameObject("AmThanh");
                Object.DontDestroyOnLoad(goc);
                nguon = new AudioSource[16];
                for (int i = 0; i < nguon.Length; i++)
                {
                    var g = new GameObject("Nguon" + i); g.transform.SetParent(goc.transform);
                    var a = g.AddComponent<AudioSource>();
                    a.playOnAwake = false; a.spatialBlend = 0.86f; a.maxDistance = 2618;
                    a.rolloffMode = AudioRolloffMode.Logarithmic; a.dopplerLevel = 0;
                    nguon[i] = a;
                }
            }
            var s = nguon[luot = (luot + 1) % nguon.Length];
            s.transform.position = p;
            s.clip = c; s.volume = AmLuong * Mathf.Clamp(0.5f + co * 0.3f, 0.3f, 1);
            s.pitch = Random.Range(0.92f, 1.08f) / Mathf.Sqrt(Mathf.Max(co, 0.3f));
            s.minDistance = 42 * co;
            s.Play();
        }
    }
}
