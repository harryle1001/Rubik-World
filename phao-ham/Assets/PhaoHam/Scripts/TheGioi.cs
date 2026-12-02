using System.Collections.Generic;
using UnityEngine;

namespace PhaoHam
{
    /// <summary>Dựng thế giới giống hệt nhau trên mọi máy (hạt giống cố định 1618):
    /// biển, đảo nhiệt đới có cây dừa, phao biên, vòng chiếm vùng giữa.</summary>
    public class TheGioi : MonoBehaviour
    {
        public const int LopSoDao = 9;
        public static readonly int LopDao = 1 << LopSoDao;
        public static TheGioi I;
        public readonly List<(Vector3 tam, float r)> daos = new();
        LineRenderer vong;

        class LuoiMau
        {
            public readonly List<Vector3> v = new(); public readonly List<Color> c = new(); public readonly List<int> t = new();
            public void Tam(Vector3 a, Vector3 b, Vector3 d, Color m)
            {
                int i = v.Count; v.Add(a); v.Add(b); v.Add(d);
                Color lm = m.linear; c.Add(lm); c.Add(lm); c.Add(lm);
                t.Add(i); t.Add(i + 1); t.Add(i + 2);
            }
            public void Tu(Vector3 a, Vector3 b, Vector3 d, Vector3 e, Color m) { Tam(a, b, d, m); Tam(a, d, e, m); }
            public void Lang(Vector3 duoi, Vector3 tren, float r0, float r1, int canh, Color m)
            {
                Vector3 truc = (tren - duoi).normalized;
                Vector3 x = Vector3.Cross(truc, Mathf.Abs(truc.y) > 0.9f ? Vector3.right : Vector3.up).normalized, z = Vector3.Cross(x, truc);
                for (int k = 0; k < canh; k++)
                {
                    float a0 = k * Mathf.PI * 2 / canh, a1 = (k + 1) * Mathf.PI * 2 / canh;
                    Vector3 d0 = x * Mathf.Cos(a0) + z * Mathf.Sin(a0), d1 = x * Mathf.Cos(a1) + z * Mathf.Sin(a1);
                    Tu(duoi + d0 * r0, tren + d0 * r1, tren + d1 * r1, duoi + d1 * r0, m);
                    Tam(tren, tren + d1 * r1, tren + d0 * r1, m);
                }
            }
            /// <summary>Hàn các đỉnh trùng vị trí để pháp tuyến mịn (dùng cho đất đảo).</summary>
            public Mesh TaoMin(string ten)
            {
                var chiSo = new Dictionary<Vector3Int, int>();
                var dinh = new List<Vector3>(); var tam = new List<int>();
                foreach (var i in t)
                {
                    var p = v[i];
                    var k = new Vector3Int(Mathf.RoundToInt(p.x * 100), Mathf.RoundToInt(p.y * 100), Mathf.RoundToInt(p.z * 100));
                    if (!chiSo.TryGetValue(k, out int j)) { j = dinh.Count; dinh.Add(p); chiSo[k] = j; }
                    tam.Add(j);
                }
                var m = new Mesh { name = ten, indexFormat = UnityEngine.Rendering.IndexFormat.UInt32 };
                m.SetVertices(dinh); m.SetTriangles(tam, 0);
                m.RecalculateNormals(); m.RecalculateBounds();
                return m;
            }
            public Mesh Tao(string ten)
            {
                var m = new Mesh { name = ten, indexFormat = UnityEngine.Rendering.IndexFormat.UInt32 };
                m.SetVertices(v); m.SetColors(c); m.SetTriangles(t, 0);
                m.RecalculateNormals(); m.RecalculateBounds();
                return m;
            }
        }

        public void Dung()
        {
            I = this;
            CaiAnhSang();
            if (!Application.isBatchMode) TaoBien();
            var rnd = new System.Random(1618);
            var dat = HieuUng.VatLieu("Dat");
            float vang = 137.508f;
            for (int i = 0; i < 26 && daos.Count < 13; i++)
            {
                float goc = i * vang * Mathf.Deg2Rad;
                float bk = 360 + (i % 5) * 186 + (float)rnd.NextDouble() * 68;
                var p = new Vector3(Mathf.Cos(goc) * bk, 0, Mathf.Sin(goc) * bk);
                if (Mathf.Abs(p.x) > 1160 || Mathf.Abs(p.z) > 1160) continue;
                if (Mathf.Abs(p.z) > 618 && Mathf.Abs(p.x) < 760) continue;     // chừa rộng chỗ xuất phát (kể cả bãi cạn quanh đảo)
                float r = 42 + (float)rnd.NextDouble() * 88;
                bool trung = false;
                foreach (var d in daos) if ((d.tam - p).magnitude < d.r + r + 110) trung = true;
                if (trung) continue;
                daos.Add((p, r));
                TaoDao(p, r, rnd, dat);
            }
            if (!Application.isBatchMode) { TaoPhao(); TaoVongChiem(); }
            Debug.Log($"[PH] thế giới: {daos.Count} đảo");
        }

        void CaiAnhSang()
        {
            var troi = Resources.Load<Material>("VatLieu/BauTroi");   // bầu trời 360° do Gemini vẽ
            if (troi != null) RenderSettings.skybox = troi;
            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.Linear;
            RenderSettings.fogColor = new Color(0.78f, 0.9f, 0.98f);
            RenderSettings.fogStartDistance = 1618; RenderSettings.fogEndDistance = 4236;
            RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Trilight;
            RenderSettings.ambientSkyColor = new Color(0.72f, 0.84f, 0.98f);
            RenderSettings.ambientEquatorColor = new Color(0.68f, 0.80f, 0.86f);
            RenderSettings.ambientGroundColor = new Color(0.38f, 0.46f, 0.5f);
            var sun = RenderSettings.sun != null ? RenderSettings.sun : FindFirstObjectByType<Light>();
            if (sun != null)
            {
                sun.transform.rotation = Quaternion.Euler(42, -26, 0);
                sun.color = new Color(1f, 0.96f, 0.88f); sun.intensity = 1.618f;
                sun.shadows = LightShadows.Soft;
            }
        }

        void TaoBien()
        {
            int n = Game.LaDienThoai ? 96 : 168; float rong = 4236, buoc = rong / n;   // điện thoại: lưới nước thưa hơn
            var v = new Vector3[(n + 1) * (n + 1)];
            var t = new int[n * n * 6];
            for (int z = 0; z <= n; z++) for (int x = 0; x <= n; x++) v[z * (n + 1) + x] = new Vector3(-rong / 2 + x * buoc, 0, -rong / 2 + z * buoc);
            int k = 0;
            for (int z = 0; z < n; z++) for (int x = 0; x < n; x++)
                {
                    int a = z * (n + 1) + x;
                    t[k++] = a; t[k++] = a + n + 1; t[k++] = a + 1; t[k++] = a + 1; t[k++] = a + n + 1; t[k++] = a + n + 2;
                }
            var m = new Mesh { name = "Bien", indexFormat = UnityEngine.Rendering.IndexFormat.UInt32, vertices = v, triangles = t };
            m.RecalculateNormals(); m.bounds = new Bounds(Vector3.zero, new Vector3(rong, 26, rong));
            var g = new GameObject("Bien");
            g.AddComponent<MeshFilter>().sharedMesh = m;
            var r = g.AddComponent<MeshRenderer>(); r.sharedMaterial = HieuUng.VatLieu("Nuoc");
            r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            var am = g.AddComponent<AudioSource>();
            am.clip = AmThanh.Lay("song"); am.loop = true; am.volume = 0.16f; am.spatialBlend = 0; am.Play();
        }

        static readonly Color Cat = new(0.98f, 0.90f, 0.66f), Co = new(0.42f, 0.80f, 0.32f), CoDam = new(0.26f, 0.62f, 0.26f), Da = new(0.62f, 0.6f, 0.56f);

        void TaoDao(Vector3 tam, float r, System.Random rnd, Material dat)
        {
            int vong = 10, canh = 42;
            float cao = r * (0.236f + (float)rnd.NextDouble() * 0.236f);
            float pha = (float)rnd.NextDouble() * 10;
            var lm = new LuoiMau();
            Vector3 Diem(int i, int k)
            {
                float u = i / (float)vong;                     // 0 tâm → 1 mép
                float a = k * Mathf.PI * 2 / canh;
                float meo = 1 + 0.236f * Mathf.Sin(a * 3 + pha) + 0.146f * Mathf.Sin(a * 5 + pha * 1.6f);
                float rr = r * meo * Mathf.Lerp(0, 1.25f, u);
                float h = u < 0.8f ? cao * (1 - Mathf.Pow(u / 0.8f, 2.6f)) * (0.85f + 0.15f * Mathf.Sin(a * 4 + pha)) + 1.6f : Mathf.Lerp(1.6f, -6, (u - 0.8f) / 0.2f);
                return new Vector3(Mathf.Cos(a) * rr, h, Mathf.Sin(a) * rr);
            }
            Color MauTai(Vector3 a, Vector3 b, Vector3 c, int i)
            {
                float h = (a.y + b.y + c.y) / 3;
                if (h < 2.6f) return Cat;
                if (h > cao * 0.86f && cao > 42) return Da;
                return ((i + (int)(h * 0.3f)) % 3 == 0) ? CoDam : Co;
            }
            for (int i = 0; i < vong; i++)
                for (int k = 0; k < canh; k++)
                {
                    Vector3 a = Diem(i, k), b = Diem(i + 1, k), c = Diem(i + 1, k + 1), d = Diem(i, k + 1);
                    if (i == 0) lm.Tam(a, c, b, MauTai(a, b, c, i));
                    else { lm.Tam(a, c, b, MauTai(a, b, c, i)); lm.Tam(a, d, c, MauTai(a, c, d, i)); }
                }
            var g = new GameObject("Dao");
            g.layer = LopSoDao;
            g.transform.position = tam;
            var mesh = lm.TaoMin("Dao");   // đất: hàn đỉnh → pháp tuyến mịn cho texture Gemini
            g.AddComponent<MeshCollider>().sharedMesh = mesh;
            if (!Application.isBatchMode)
            {
                g.AddComponent<MeshFilter>().sharedMesh = mesh;
                g.AddComponent<MeshRenderer>().sharedMaterial = HieuUng.VatLieu("DaoTex");
                // cây dừa trên vùng cỏ (lưới riêng, màu theo đỉnh)
                var cay = new LuoiMau();
                int soCay = 3 + (int)(r / 26);
                for (int c = 0; c < soCay; c++)
                {
                    float a = (float)rnd.NextDouble() * Mathf.PI * 2, u = 0.2f + (float)rnd.NextDouble() * 0.5f;
                    int kk = Mathf.RoundToInt(a / (Mathf.PI * 2) * canh) % canh; int ii = Mathf.RoundToInt(u * vong);
                    Vector3 goc = Diem(ii, kk); goc.y -= 0.6f;
                    CayDua(cay, goc, 10 + (float)rnd.NextDouble() * 6.8f, (float)rnd.NextDouble() * 6.28f);
                }
                var gc = new GameObject("CayDua");
                gc.transform.SetParent(g.transform, false);
                gc.AddComponent<MeshFilter>().sharedMesh = cay.Tao("CayDua");
                gc.AddComponent<MeshRenderer>().sharedMaterial = dat;
            }
        }

        static void CayDua(LuoiMau lm, Vector3 goc, float cao, float xoay)
        {
            Color than = new(0.62f, 0.44f, 0.26f), la = new(0.30f, 0.72f, 0.26f), laSang = new(0.46f, 0.84f, 0.30f);
            Vector3 cong = new Vector3(Mathf.Cos(xoay), 0, Mathf.Sin(xoay)) * cao * 0.236f;
            Vector3 p = goc;
            for (int s = 0; s < 4; s++)
            {
                float u0 = s / 4f, u1 = (s + 1) / 4f;
                Vector3 a = goc + Vector3.up * cao * u0 + cong * u0 * u0, b = goc + Vector3.up * cao * u1 + cong * u1 * u1;
                lm.Lang(a, b, 0.5f - u0 * 0.16f, 0.5f - u1 * 0.16f, 6, than);
                p = b;
            }
            for (int k = 0; k < 6; k++)
            {
                float a = xoay + k * Mathf.PI * 2 / 6;
                Vector3 h = new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a));
                Vector3 ngang = Vector3.Cross(Vector3.up, h) * 1.3f;
                Vector3 giua = p + h * cao * 0.3f + Vector3.up * 0.8f, cuoi = p + h * cao * 0.56f - Vector3.up * cao * 0.16f;
                var m = k % 2 == 0 ? la : laSang;
                lm.Tam(p, giua + ngang, giua - ngang, m); lm.Tam(p, giua - ngang, giua + ngang, m);
                lm.Tam(giua + ngang, cuoi, giua - ngang, m); lm.Tam(giua - ngang, cuoi, giua + ngang, m);
            }
        }

        void TaoPhao()
        {
            var lm = new LuoiMau();
            float b = BangTau.NuaBanDo;
            for (float s = -b; s <= b; s += 110)
                foreach (var p in new[] { new Vector3(s, 0, -b), new Vector3(s, 0, b), new Vector3(-b, 0, s), new Vector3(b, 0, s) })
                {
                    lm.Lang(p + Vector3.down * 1.6f, p + Vector3.up * 1.6f, 1.6f, 1.6f, 8, new Color(0.98f, 0.36f, 0.28f));
                    lm.Lang(p + Vector3.up * 1.6f, p + Vector3.up * 2.6f, 1.3f, 0.6f, 8, Color.white);
                    lm.Lang(p + Vector3.up * 2.6f, p + Vector3.up * 6.8f, 0.2f, 0.2f, 4, new Color(0.98f, 0.8f, 0.2f));
                }
            var g = new GameObject("PhaoBien");
            g.AddComponent<MeshFilter>().sharedMesh = lm.Tao("PhaoBien");
            g.AddComponent<MeshRenderer>().sharedMaterial = HieuUng.VatLieu("Dat");
        }

        void TaoVongChiem()
        {
            var g = new GameObject("VongChiem");
            vong = g.AddComponent<LineRenderer>();
            int n = 110;
            vong.positionCount = n; vong.loop = true; vong.useWorldSpace = true;
            for (int i = 0; i < n; i++)
            {
                float a = i * Mathf.PI * 2 / n;
                vong.SetPosition(i, new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a)) * TranDau.BanKinhChiem + Vector3.up * 1.6f);
            }
            vong.widthMultiplier = 6.8f;
            vong.sharedMaterial = HieuUng.VatLieu("Vong");
            vong.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            vong.alignment = LineAlignment.View;
        }

        void Update()
        {
            if (vong == null) return;
            float c = TranDau.I != null ? TranDau.I.chiem.Value / 100f : 0;
            Color m = c > 0.01f ? Color.Lerp(Color.white, ShipNet.MauDoi[0], c) : c < -0.01f ? Color.Lerp(Color.white, ShipNet.MauDoi[1], -c) : Color.white;
            m.a = 0.42f + 0.2f * Mathf.Sin(Time.time * 2.6f);
            vong.startColor = vong.endColor = m;
        }
    }
}
