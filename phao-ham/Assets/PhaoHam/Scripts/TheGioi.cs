using System.Collections.Generic;
using UnityEngine;

namespace PhaoHam
{
    /// <summary>Dựng thế giới giống hệt nhau trên mọi máy (hạt giống cố định 1618):
    /// biển, đảo nhiệt đới (đá, bãi cát, cỏ, cây dừa), phao biên, vòng chiếm vùng giữa.
    /// Bốn kiểu đảo (cát dừa · vách đá cao · san hô vòng có phá nước · đá nhọn) — kiểu suy từ số thứ tự đảo nên mọi máy giống nhau.
    /// Va chạm đảo (MeshCollider, lớp LopDao) dựng từ lưới thô theo kiểu đảo (cả cột đá) — giống hệt trên máy chủ và máy khách;
    /// chi tiết thêm (điểm nhấn, hoa, san hô… xem CanhVatDao.cs) chỉ là hình ảnh, có LOD xa/gần.</summary>
    public partial class TheGioi : MonoBehaviour
    {
        public const int LopSoDao = 9;
        public static readonly int LopDao = 1 << LopSoDao;
        public static TheGioi I;
        public readonly List<(Vector3 tam, float r)> daos = new();
        public enum KieuDao : byte { CatDua, VachDa, SanHoVong, DaNhon }
        /// <summary>Kiểu của từng đảo, song song với <see cref="daos"/>.</summary>
        public readonly List<KieuDao> kieuDaos = new();
        /// <summary>Vị trí đèn hải đăng (thế giới) — CanhVat.cs vẽ chùm sáng quay khi trời tối/mưa.</summary>
        public readonly List<Vector3> denHaiDang = new();
        LineRenderer vong;
        Transform bien; float buocBien;

        internal class LuoiMau
        {
            public readonly List<Vector3> v = new(); public readonly List<Color> c = new(); public readonly List<int> t = new();
            /// <summary>Mức lay theo gió cho các tam giác thêm vào sau (ghi vào alpha màu đỉnh; 0 = đứng yên).</summary>
            public float lay;
            public void Tam(Vector3 a, Vector3 b, Vector3 d, Color m) => Tam(a, b, d, m, m, m, lay, lay, lay);
            public void Tam(Vector3 a, Vector3 b, Vector3 d, Color ma, Color mb, Color md, float la, float lb, float ld)
            {
                int i = v.Count; v.Add(a); v.Add(b); v.Add(d);
                Color A = ma.linear, B = mb.linear, D = md.linear; A.a = la; B.a = lb; D.a = ld;
                c.Add(A); c.Add(B); c.Add(D);
                t.Add(i); t.Add(i + 1); t.Add(i + 2);
            }
            /// <summary>Tam giác hai mặt (lá, cỏ).</summary>
            public void Tam2(Vector3 a, Vector3 b, Vector3 d, Color ma, Color mb, Color md, float la, float lb, float ld)
            { Tam(a, b, d, ma, mb, md, la, lb, ld); Tam(a, d, b, ma, md, mb, la, ld, lb); }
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
            /// <summary>Tam giác tự quay mặt ra phía <paramref name="ngoai"/> (khỏi phải nhớ chiều cuốn đỉnh).</summary>
            public void TamNgoai(Vector3 a, Vector3 b, Vector3 d, Vector3 ngoai, Color m)
            {
                if (Vector3.Dot(Vector3.Cross(b - a, d - a), ngoai) < 0) (b, d) = (d, b);
                Tam(a, b, d, m);
            }
            public void TuNgoai(Vector3 a, Vector3 b, Vector3 d, Vector3 e, Vector3 ngoai, Color m)
            { TamNgoai(a, b, d, ngoai, m); TamNgoai(a, d, e, ngoai, m); }
            /// <summary>Hộp xoay q, nửa kích thước h (m).</summary>
            public void Hop(Vector3 c, Quaternion q, Vector3 h, Color m)
            {
                Vector3 X = q * Vector3.right * h.x, Y = q * Vector3.up * h.y, Z = q * Vector3.forward * h.z;
                void Mat(Vector3 N, Vector3 U, Vector3 W) => TuNgoai(c + N - U - W, c + N + U - W, c + N + U + W, c + N - U + W, N, m);
                Mat(Y, X, Z); Mat(-Y, X, Z); Mat(X, Y, Z); Mat(-X, Y, Z); Mat(Z, X, Y); Mat(-Z, X, Y);
            }
            /// <summary>Chép nguyên một lưới (kit Blender, màu đỉnh đã tuyến tính, alpha = lay) qua ma trận <paramref name="m"/>.</summary>
            public void ChepLuoi(Vector3[] dinh, Color[] mau, int[] tamGiac, Matrix4x4 m)
            {
                int goc = v.Count;
                for (int i = 0; i < dinh.Length; i++) { v.Add(m.MultiplyPoint3x4(dinh[i])); c.Add(mau[i]); }
                foreach (int i in tamGiac) t.Add(goc + i);
            }
            public bool Rong => t.Count == 0;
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
            gameObject.AddComponent<ThoiTiet>().Cai();   // trời, nắng, sương, mưa (hạt giống do máy chủ phát)
            if (!Application.isBatchMode)
            {
                if (Game.LaDienThoai) Shader.EnableKeyword("PH_THAP"); else Shader.DisableKeyword("PH_THAP");
                TaoBien();
            }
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
                TaoDao(p, r, rnd, dat, daos.Count);
            }
            if (!Application.isBatchMode)
            {
                TaoPhao(); TaoVongChiem();
                gameObject.AddComponent<CanhVat>().Dung(this);   // hải âu, cá chuồn, cầu vồng, đèn hải đăng (chỉ hình ảnh)
            }
            Debug.Log($"[PH] thế giới: {daos.Count} đảo ({string.Join(", ", kieuDaos)}), {denHaiDang.Count} hải đăng");
        }

        // ───────────────────────── biển: lưới xuyên tâm dày ở gần, thưa ở xa, bám theo camera

        void TaoBien()
        {
            bool dt = Game.LaDienThoai;
            int n = dt ? 96 : 192;                 // số cạnh quanh vòng
            float r0 = dt ? 4.2f : 2.6f, rMax = 4436;
            buocBien = r0;
            var banKinh = new List<float> { r0 };
            while (banKinh[banKinh.Count - 1] < rMax) { float rk = banKinh[banKinh.Count - 1]; banKinh.Add(rk + Mathf.Max(r0, rk * Mathf.PI * 2 / n)); }
            var v = new List<Vector3> { Vector3.zero };
            foreach (float rk in banKinh)
                for (int k = 0; k < n; k++) { float a = k * Mathf.PI * 2 / n; v.Add(new Vector3(Mathf.Cos(a) * rk, 0, Mathf.Sin(a) * rk)); }
            var t = new List<int>(banKinh.Count * n * 6);
            for (int k = 0; k < n; k++) { t.Add(0); t.Add(1 + (k + 1) % n); t.Add(1 + k); }
            for (int j = 0; j + 1 < banKinh.Count; j++)
            {
                int a0 = 1 + j * n, a1 = 1 + (j + 1) * n;
                for (int k = 0; k < n; k++)
                {
                    int k1 = (k + 1) % n;
                    t.Add(a0 + k); t.Add(a0 + k1); t.Add(a1 + k);
                    t.Add(a0 + k1); t.Add(a1 + k1); t.Add(a1 + k);
                }
            }
            var m = new Mesh { name = "Bien", indexFormat = UnityEngine.Rendering.IndexFormat.UInt32 };
            m.SetVertices(v); m.SetTriangles(t, 0);
            var pt = new Vector3[v.Count]; for (int i = 0; i < pt.Length; i++) pt[i] = Vector3.up;
            m.normals = pt;
            m.bounds = new Bounds(Vector3.zero, new Vector3(rMax * 2.2f, 26, rMax * 2.2f));
            var g = new GameObject("Bien");
            bien = g.transform;
            g.AddComponent<MeshFilter>().sharedMesh = m;
            var mr = g.AddComponent<MeshRenderer>(); mr.sharedMaterial = HieuUng.VatLieu("Nuoc");
            mr.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            mr.reflectionProbeUsage = UnityEngine.Rendering.ReflectionProbeUsage.Off;
            var am = g.AddComponent<AudioSource>();
            am.clip = AmThanh.Lay("song"); am.loop = true; am.volume = 0.16f; am.spatialBlend = 0; am.Play();
            Debug.Log($"[PH] biển: {v.Count} đỉnh, {banKinh.Count} vòng");
        }

        // ───────────────────────── đảo

        static readonly Color Cat = new(0.98f, 0.90f, 0.66f), Co = new(0.42f, 0.80f, 0.32f), CoDam = new(0.26f, 0.62f, 0.26f), Da = new(0.62f, 0.6f, 0.56f);

        struct Cay { public float a, u, cao, xoay; }

        // kiểu đảo theo số thứ tự (1..13) — cố định, không rút thêm số ngẫu nhiên → vị trí đảo y như bản cũ
        static readonly KieuDao[] MauKieu =
        {
            KieuDao.CatDua, KieuDao.VachDa, KieuDao.SanHoVong, KieuDao.CatDua, KieuDao.DaNhon, KieuDao.VachDa, KieuDao.CatDua,
            KieuDao.SanHoVong, KieuDao.CatDua, KieuDao.VachDa, KieuDao.DaNhon, KieuDao.CatDua, KieuDao.VachDa,
        };
        readonly int[] demKieu = new int[4];   // đã có bao nhiêu đảo mỗi kiểu (chia điểm nhấn)

        void TaoDao(Vector3 tam, float r, System.Random rnd, Material dat, int so)
        {
            int vong = 10, canh = 42;
            float cao = r * (0.236f + (float)rnd.NextDouble() * 0.236f);
            float pha = (float)rnd.NextDouble() * 10;
            var kieu = MauKieu[(so - 1) % MauKieu.Length];
            if (kieu == KieuDao.SanHoVong && r < 68) kieu = KieuDao.CatDua;   // đảo nhỏ quá thì không đủ chỗ cho phá nước
            kieuDaos.Add(kieu);
            switch (kieu)
            {
                case KieuDao.CatDua: cao *= 0.618f; break;                       // đồi thấp, bãi cát dài
                case KieuDao.VachDa: cao = Mathf.Max(cao * 1.382f, 26); break;   // cao nguyên dựng đứng
                case KieuDao.SanHoVong: cao = 4.2f; break;
                case KieuDao.DaNhon: cao = 6.8f; break;                          // nền thấp, cột đá dựng riêng
            }

            // độ cao theo (u: 0 tâm → 1 mép, a: góc) cho từng kiểu đảo; mép ngoài chung: 1,6 m ở u=0,8 → -6 m ở u=1
            float CaoTai(float u, float a)
            {
                if (u >= 0.8f) return Mathf.Lerp(1.6f, -6, (u - 0.8f) / 0.2f);
                switch (kieu)
                {
                    case KieuDao.VachDa:
                    {
                        float dinh = cao * (0.9f + 0.1f * Mathf.Sin(a * 3 + pha)) * (1 - 0.16f * Mathf.Pow(Mathf.Min(u, 0.5f) / 0.5f, 2));
                        if (u < 0.5f) return dinh;
                        if (u < 0.62f) return Mathf.Lerp(dinh, 4.2f, Mathf.SmoothStep(0, 1, (u - 0.5f) / 0.12f));   // vách
                        return Mathf.Lerp(4.2f, 1.6f, (u - 0.62f) / 0.18f);                                         // bãi dưới chân vách
                    }
                    case KieuDao.SanHoVong:
                    {
                        float dinhVong = cao + 1.6f * Mathf.Sin(a * 2 + pha);
                        if (u < 0.42f) return -2.2f + 0.62f * Mathf.Sin(a * 5 + pha) * (u / 0.42f);                // phá nước nông
                        if (u < 0.56f) return Mathf.Lerp(-2.2f, dinhVong, Mathf.SmoothStep(0, 1, (u - 0.42f) / 0.14f));
                        if (u < 0.72f) return dinhVong;
                        return Mathf.Lerp(dinhVong, 1.6f, (u - 0.72f) / 0.08f);
                    }
                    default:
                        return cao * (1 - Mathf.Pow(u / 0.8f, 2.6f)) * (0.85f + 0.15f * Mathf.Sin(a * 4 + pha)) + 1.6f;
                }
            }

            // hình đảo theo (u, a). chiTiet: thêm gồ ghề nhỏ trên cạn (chỉ hình ảnh).
            Vector3 DiemF(float u, float a, bool chiTiet)
            {
                float meo = 1 + 0.236f * Mathf.Sin(a * 3 + pha) + 0.146f * Mathf.Sin(a * 5 + pha * 1.6f);
                float rr = r * meo * Mathf.Lerp(0, 1.25f, u);
                float h = CaoTai(u, a);
                var p = new Vector3(Mathf.Cos(a) * rr, h, Mathf.Sin(a) * rr);
                if (chiTiet && u < 0.72f)
                {
                    float gg = Mathf.PerlinNoise(p.x * 0.062f + pha * 7, p.z * 0.062f) - 0.5f;
                    float nho = Mathf.PerlinNoise(p.x * 0.26f + 31, p.z * 0.26f + pha) - 0.5f;
                    p.y += (gg * 2.6f + nho * 0.618f) * Mathf.SmoothStep(0, 1, (0.72f - u) / 0.16f);
                }
                return p;
            }
            Vector3 Diem(int i, int k) => DiemF(i / (float)vong, k * Mathf.PI * 2 / canh, false);

            // va chạm: lưới thô y hệt bản cũ (máy chủ & máy khách giống nhau)
            var lm = new LuoiMau();
            for (int i = 0; i < vong; i++)
                for (int k = 0; k < canh; k++)
                {
                    Vector3 a = Diem(i, k), b = Diem(i + 1, k), c = Diem(i + 1, k + 1), d = Diem(i, k + 1);
                    if (i == 0) lm.Tam(a, c, b, Color.white);
                    else { lm.Tam(a, c, b, Color.white); lm.Tam(a, d, c, Color.white); }
                }
            // đảo đá nhọn: 3–5 cột đá dựng (có va chạm — chắn đạn, làm chỗ nấp). Hạt giống riêng theo số đảo,
            // không đụng chuỗi ngẫu nhiên chung → máy chủ (batchmode) và máy khách dựng y hệt.
            var cots = new List<(Vector3 goc, float cao, float bk, float xoay, float nghieng)>();
            if (kieu == KieuDao.DaNhon)
            {
                var rk = new System.Random(1618 * 42 + so);
                int soCot = 3 + rk.Next(3);
                for (int c = 0; c < soCot; c++)
                {
                    float a = (float)rk.NextDouble() * Mathf.PI * 2, u = 0.1f + (float)rk.NextDouble() * 0.42f;
                    float caoCot = Mathf.Clamp(r * (0.382f + (float)rk.NextDouble() * 0.472f), 26, 86);
                    float bk = Mathf.Clamp(caoCot * 0.13f + (float)rk.NextDouble() * 2.6f, 4.2f, 11);
                    float xoay = (float)rk.NextDouble() * Mathf.PI * 2, nghieng = (float)rk.NextDouble() * 0.16f;
                    cots.Add((DiemF(u, a, false), caoCot, bk, xoay, nghieng));
                }
                foreach (var ct in cots) CotDa(lm, ct.goc, ct.cao, ct.bk, ct.xoay, ct.nghieng, 4, 6);
            }
            var g = new GameObject("Dao");
            g.layer = LopSoDao;
            g.transform.position = tam;
            var meshTho = lm.TaoMin("Dao");
            g.AddComponent<MeshCollider>().sharedMesh = meshTho;

            // cây dừa: luôn rút đúng 4 số ngẫu nhiên/cây như bản cũ để thứ tự hạt giống không lệch giữa máy chủ (batchmode) và máy khách
            int soCay = 3 + (int)(r / 26);
            var cays = new List<Cay>(soCay);
            for (int c = 0; c < soCay; c++)
            {
                var cy = new Cay { a = (float)rnd.NextDouble() * Mathf.PI * 2, u = 0.2f + (float)rnd.NextDouble() * 0.5f };
                cy.cao = 10 + (float)rnd.NextDouble() * 6.8f; cy.xoay = (float)rnd.NextDouble() * 6.28f;
                cays.Add(cy);
            }
            if (Application.isBatchMode) return;

            bool dt = Game.LaDienThoai;
            var rr2 = new System.Random(1618 * 26 + so);        // ngẫu nhiên riêng cho trang trí — không ảnh hưởng va chạm
            float Ng() => (float)rr2.NextDouble();

            // đất chi tiết (gần)
            int vongMin = dt ? 18 : 26, canhMin = dt ? 68 : 110;
            var lmMin = new LuoiMau();
            for (int i = 0; i < vongMin; i++)
                for (int k = 0; k < canhMin; k++)
                {
                    float u0 = i / (float)vongMin, u1 = (i + 1) / (float)vongMin;
                    float a0 = k * Mathf.PI * 2 / canhMin, a1 = (k + 1) * Mathf.PI * 2 / canhMin;
                    Vector3 a = DiemF(u0, a0, true), b = DiemF(u1, a0, true), c = DiemF(u1, a1, true), d = DiemF(u0, a1, true);
                    if (i == 0) lmMin.Tam(a, c, b, Color.white);
                    else { lmMin.Tam(a, c, b, Color.white); lmMin.Tam(a, d, c, Color.white); }
                }
            bool kitCot = KhoDao.Co("Dao_DaVoi");                             // kit Blender: cột đá vôi vẽ ở lưới trang trí, không ở đất triplanar
            if (!kitCot) foreach (var ct in cots) CotDa(lmMin, ct.goc, ct.cao, ct.bk, ct.xoay, ct.nghieng, 8, 9);
            var meshMin = lmMin.TaoMin("DaoMin");

            var full = new LuoiMau(); var vua = new LuoiMau(); var tho = new LuoiMau();
            bool LaDatCo(float u, float a, out Vector3 p)
            {
                p = DiemF(u, a, true);
                return p.y > 3.6f;
            }
            // cây dừa trong đảo: dời vào đúng phần đất có thể trồng của từng kiểu đảo (chỉ hình ảnh)
            float UCay(float u) => kieu switch
            {
                KieuDao.SanHoVong => 0.56f + (u - 0.2f) / 0.5f * 0.16f,   // trên vành san hô
                KieuDao.VachDa => u * 0.68f,                               // trên cao nguyên
                _ => u,
            };

            // cây dừa: dáng nghiêng, số tàu lá, chùm dừa khác nhau
            foreach (var cy in cays)
            {
                Vector3 goc = DiemF(UCay(cy.u), cy.a, true); goc.y -= 0.6f;
                if (goc.y < 2.2f) continue;
                float nghieng = 0.16f + Ng() * 0.26f; int soLa = 6 + (int)(Ng() * 4);
                float bt = Ng();
                if (!Dua(full, goc, cy.cao, cy.xoay, nghieng, bt) || !Dua(vua, goc, cy.cao, cy.xoay, nghieng, bt))
                { CayDua(full, goc, cy.cao, cy.xoay, nghieng, soLa, bt, true); CayDua(vua, goc, cy.cao, cy.xoay, nghieng, soLa, 0.5f, true); }
                CayDua(tho, goc, cy.cao, cy.xoay, nghieng, 5, 0.5f, false);
            }
            // thêm dừa ven bãi, ngả ra biển
            int soVen = (int)(r / 42) + (int)(Ng() * 2);
            for (int c = 0; c < soVen; c++)
            {
                float a = Ng() * Mathf.PI * 2, u = 0.6f + Ng() * 0.1f;
                Vector3 goc = DiemF(u, a, true); goc.y -= 0.4f;
                if (goc.y < 2.2f) continue;
                float cao2 = 8.5f + Ng() * 6.8f, nghieng = 0.38f + Ng() * 0.26f;
                float xoay = a + (Ng() - 0.5f) * 0.8f;           // ngả ra phía biển
                int soLa = 6 + (int)(Ng() * 3);
                float bt = Ng();
                if (!Dua(full, goc, cao2, xoay, nghieng, bt) || !Dua(vua, goc, cao2, xoay, nghieng, bt))
                { CayDua(full, goc, cao2, xoay, nghieng, soLa, bt, true); CayDua(vua, goc, cao2, xoay, nghieng, soLa, 0.5f, true); }
                CayDua(tho, goc, cao2, xoay, nghieng, 5, 0.5f, false);
            }
            // đá: ven bờ (nửa chìm) + vài tảng trên cạn
            int soDa = 3 + (int)(r / 16);
            for (int c = 0; c < soDa; c++)
            {
                float a = Ng() * Mathf.PI * 2, u = 0.74f + Ng() * 0.18f;
                Vector3 p = DiemF(u, a, true);
                float co = 1.6f + Ng() * Ng() * 5.2f;
                if (!DaKit(full, p + Vector3.down * co * 0.3f, co, rr2)) TangDa(full, p + Vector3.down * co * 0.3f, co, rr2);
                if (co > 3.2f && !DaKit(vua, p + Vector3.down * co * 0.3f, co, rr2)) TangDa(vua, p + Vector3.down * co * 0.3f, co, rr2);
            }
            int soDaCan = 2 + (int)(Ng() * 3);
            for (int c = 0; c < soDaCan; c++)
            {
                float a = Ng() * Mathf.PI * 2, u = 0.3f + Ng() * 0.3f;
                Vector3 p = DiemF(u, a, true);
                float co = 1.2f + Ng() * 2.6f;
                if (!DaKit(full, p + Vector3.down * co * 0.38f, co, rr2)) TangDa(full, p + Vector3.down * co * 0.38f, co, rr2);
                if (!DaKit(vua, p + Vector3.down * co * 0.38f, co, rr2)) TangDa(vua, p + Vector3.down * co * 0.38f, co, rr2);
            }
            // bụi cây thấp quanh gốc dừa
            int soBui = (int)(r / 13);
            for (int c = 0; c < soBui; c++)
                if (LaDatCo(0.16f + Ng() * 0.5f, Ng() * Mathf.PI * 2, out var p))
                {
                    Bui(full, p, 1.2f + Ng() * 1.6f, rr2);
                    Bui(vua, p, 1.2f + Ng() * 1.6f, rr2);
                }
            // cỏ lay (chỉ lưới gần)
            int soCo = (int)(r * (dt ? 0.618f : 1.618f));
            for (int c = 0; c < soCo; c++)
                if (LaDatCo(0.12f + Ng() * 0.56f, Ng() * Mathf.PI * 2, out var p)) BuiCo(full, p + Vector3.down * 0.1f, rr2);

            // theo kiểu đảo: hải đăng, xác tàu, cầu tàu + chòi, lều ngư dân, cây tán, hoa, san hô, rong, đá ngầm (CanhVatDao.cs)
            if (kitCot)
                for (int k = 0; k < cots.Count; k++)
                {
                    var ct = cots[k];
                    var goc = ct.goc + Vector3.down * 1.6f;
                    foreach (var l in new[] { full, vua })
                        KhoDao.VeCot(l, "Dao_DaVoi", so + k, goc, ct.xoay, ct.cao + 1.6f, ct.bk * 1.08f, ct.nghieng);
                }
            // đảo vách đá: phủ vòng vách Blender (Dao_Vach_*) lên dải vách u 0,5→0,62 — chỉ hình ảnh, va chạm vẫn là lưới thô
            if (kieu == KieuDao.VachDa && KhoDao.Co("Dao_Vach"))
            {
                float chuVi = Mathf.PI * 2 * r * 0.73f;
                int soManh = Mathf.Max(6, Mathf.CeilToInt(chuVi / 29f));
                for (int k = 0; k < soManh; k++)
                {
                    float a = (k + 0.5f) * Mathf.PI * 2 / soManh;
                    Vector3 dinh = DiemF(0.5f, a, false), chan = DiemF(0.62f, a, false);
                    Vector3 goc = DiemF(0.618f, a, false); goc.y = chan.y - 1.6f;   // sát chân vách để mặt đất thô không lộ ra trước
                    float caoV = dinh.y - goc.y + 1.6f;
                    float rongV = new Vector2(goc.x, goc.z).magnitude * Mathf.PI * 2 / soManh * 1.618f;   // chồng mí φ để không hở khe
                    int chon = KhoDao.ChonGanCao("Dao_Vach", caoV);
                    foreach (var l in new[] { full, vua }) KhoDao.VeVach(l, "Dao_Vach", chon, goc, a, rongV, caoV);
                }
            }
            TrangTriKieu(kieu, tam, r, (uu, aa) => DiemF(uu, aa, true), cots, full, vua, tho, rr2, dt);

            // LOD: gần = đất chi tiết + cây + đá + cỏ · vừa = bỏ cỏ, đá nhỏ · xa = đất thô + cây đơn giản
            var dao = HieuUng.VatLieu("DaoTex");
            Renderer Con(string ten, Mesh mesh, Material vl, bool bong)
            {
                var o = new GameObject(ten);
                o.transform.SetParent(g.transform, false);
                o.AddComponent<MeshFilter>().sharedMesh = mesh;
                var mr = o.AddComponent<MeshRenderer>(); mr.sharedMaterial = vl;
                mr.shadowCastingMode = bong ? UnityEngine.Rendering.ShadowCastingMode.On : UnityEngine.Rendering.ShadowCastingMode.Off;
                return mr;
            }
            var rDatMin = Con("DatGan", meshMin, dao, true);
            var rDatTho = Con("DatXa", meshTho, dao, true);
            var rFull = Con("TrangTriGan", full.Tao("TrangTriGan"), dat, true);
            var rVua = Con("TrangTriVua", vua.Tao("TrangTriVua"), dat, true);
            var rTho = Con("TrangTriXa", tho.Tao("TrangTriXa"), dat, false);
            var lg = g.AddComponent<LODGroup>();
            lg.fadeMode = LODFadeMode.None;
            lg.SetLODs(new[]
            {
                new LOD(0.42f, new[] { rDatMin, rFull }),
                new LOD(0.12f, new[] { rDatMin, rVua }),
                new LOD(0f, new[] { rDatTho, rTho }),
            });
            lg.RecalculateBounds();
        }

        /// <summary>Dừa từ kit Blender (Dao_Dua_*): chọn biến thể theo <paramref name="bien"/>, co theo chiều cao, ngả theo độ cong thân.</summary>
        static bool Dua(LuoiMau lm, Vector3 goc, float cao, float xoay, float nghieng, float bien)
        {
            int n = KhoDao.SoBienThe("Dao_Dua");
            return n > 0 && KhoDao.VeCao(lm, "Dao_Dua", (int)(bien * n), goc, xoay, cao, nghieng * 0.382f);
        }

        /// <summary>Tảng đá từ kit (Dao_Da_*, biến thể xếp theo cỡ) — cỡ <paramref name="co"/> m.</summary>
        static bool DaKit(LuoiMau lm, Vector3 tam, float co, System.Random rr)
        {
            int n = KhoDao.SoBienThe("Dao_Da");
            if (n == 0) return false;
            int k = Mathf.Clamp(Mathf.FloorToInt(co / 6.8f * n), 0, n - 1);
            float c = KhoDao.Cao("Dao_Da", k);
            return KhoDao.Ve(lm, "Dao_Da", k, tam + Vector3.down * co * 0.1f, (float)rr.NextDouble() * 6.28f, c > 0.01f ? co / c : 1);
        }

        /// <summary>Cây dừa. nghieng: độ cong thân · soLa: số tàu lá · bien: biến thể màu/chùm dừa · chiTiet: lá cong nhiều đốt.</summary>
        static void CayDua(LuoiMau lm, Vector3 goc, float cao, float xoay, float nghieng, int soLa, float bien, bool chiTiet)
        {
            Color than = new(0.62f, 0.44f, 0.26f), thanDam = new(0.48f, 0.34f, 0.2f);
            Color la = Color.Lerp(new(0.30f, 0.72f, 0.26f), new(0.36f, 0.66f, 0.2f), bien), laSang = new(0.46f, 0.84f, 0.30f), laVang = new(0.72f, 0.80f, 0.32f);
            Vector3 huong = new Vector3(Mathf.Cos(xoay), 0, Mathf.Sin(xoay));
            Vector3 cong = huong * cao * nghieng;
            int dot = chiTiet ? 6 : 3;
            Vector3 p = goc;
            lm.lay = 0;
            for (int s = 0; s < dot; s++)
            {
                float u0 = s / (float)dot, u1 = (s + 1) / (float)dot;
                Vector3 a = goc + Vector3.up * cao * u0 + cong * u0 * u0, b = goc + Vector3.up * cao * u1 + cong * u1 * u1;
                lm.lay = u0 * 0.16f;
                lm.Lang(a, b, 0.5f - u0 * 0.18f, 0.5f - u1 * 0.18f, chiTiet ? 7 : 5, s % 2 == 0 ? than : thanDam);   // đốt thân sáng/tối xen kẽ
                p = b;
            }
            lm.lay = 0;
            if (chiTiet && bien > 0.3f)
            {   // chùm dừa dưới tán
                Color qua = bien > 0.7f ? new Color(0.5f, 0.62f, 0.2f) : new Color(0.46f, 0.32f, 0.16f);
                for (int q = 0; q < 3; q++)
                {
                    float aq = xoay + q * 2.1f;
                    Vector3 c = p + new Vector3(Mathf.Cos(aq), 0, Mathf.Sin(aq)) * 0.42f + Vector3.down * 0.5f;
                    lm.Lang(c + Vector3.down * 0.36f, c + Vector3.up * 0.36f, 0.36f, 0.26f, 5, qua);
                }
            }
            for (int k = 0; k < soLa; k++)
            {
                float a = xoay + k * Mathf.PI * 2 / soLa + (k % 2) * 0.2f;
                Vector3 h = new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a));
                Vector3 ngang = Vector3.Cross(Vector3.up, h);
                float dai = cao * (0.5f + (k % 3) * 0.06f), ru = 0.16f + (k % 2) * 0.06f;
                var m = k % 3 == 0 ? laSang : k % 3 == 1 ? la : Color.Lerp(la, laVang, 0.3f);
                if (!chiTiet)
                {
                    Vector3 giua = p + h * dai * 0.54f + Vector3.up * 0.8f, cuoi = p + h * dai - Vector3.up * dai * ru * 1.6f;
                    lm.Tam2(p, giua + ngang * 1.3f, giua - ngang * 1.3f, m, m, m, 0, 0.6f, 0.6f);
                    lm.Tam2(giua + ngang * 1.3f, cuoi, giua - ngang * 1.3f, m, m, m, 0.6f, 1, 0.6f);
                    continue;
                }
                // tàu lá cong 4 đốt: cuống → ngọn, rộng giữa, rủ xuống ở ngọn
                const int D = 4;
                Vector3 truoc = p; float rongTruoc = 0.1f;
                for (int s = 1; s <= D; s++)
                {
                    float u = s / (float)D;
                    Vector3 q = p + h * dai * u + Vector3.up * (dai * 0.26f * u - dai * (0.26f + ru) * u * u * 1.3f);
                    float rong = Mathf.Sin(Mathf.PI * Mathf.Min(u * 1.1f, 1)) * 1.6f + 0.06f;
                    Color mu0 = Color.Lerp(m, laSang, 0.2f), mu1 = Color.Lerp(m, laVang, u * 0.26f);
                    float l0 = (u - 1f / D), l1 = u;
                    // nửa trái và nửa phải của lá, gân giữa hơi gập lên
                    Vector3 gan0 = truoc + Vector3.up * 0.06f, gan1 = q + Vector3.up * 0.06f;
                    lm.Tam2(gan0, truoc + ngang * rongTruoc, q + ngang * rong, mu0, mu0, mu1, l0, l0, l1);
                    lm.Tam2(gan0, q + ngang * rong, gan1, mu0, mu1, mu1, l0, l1, l1);
                    lm.Tam2(gan0, gan1, q - ngang * rong, mu0, mu1, mu1, l0, l1, l1);
                    lm.Tam2(gan0, q - ngang * rong, truoc - ngang * rongTruoc, mu0, mu1, mu0, l0, l1, l0);
                    truoc = q; rongTruoc = rong;
                }
            }
        }

        /// <summary>Tảng đá đa giác méo (phẳng mặt — hợp phong cách hoạt hình). Đáy sẫm như ướt.</summary>
        static void TangDa(LuoiMau lm, Vector3 tam, float co, System.Random rr)
        {
            const int V = 4, K = 6;
            var diem = new Vector3[V + 1, K];
            float det = (float)rr.NextDouble() * 6.28f, det2 = 0.62f + (float)rr.NextDouble() * 0.38f;
            for (int i = 0; i <= V; i++)
                for (int k = 0; k < K; k++)
                {
                    float vi = Mathf.PI * i / V - Mathf.PI / 2, kinh = k * Mathf.PI * 2 / K + det;
                    float meo = 0.72f + 0.42f * (float)rr.NextDouble();
                    diem[i, k] = tam + new Vector3(Mathf.Cos(vi) * Mathf.Cos(kinh) * co, Mathf.Sin(vi) * co * det2, Mathf.Cos(vi) * Mathf.Sin(kinh) * co) * meo;
                }
            Color sang = Color.Lerp(Da, Color.white, (float)rr.NextDouble() * 0.16f), toi = new(0.36f, 0.36f, 0.34f);
            lm.lay = 0;
            for (int i = 0; i < V; i++)
                for (int k = 0; k < K; k++)
                {
                    int k1 = (k + 1) % K;
                    Vector3 a = diem[i, k], b = diem[i + 1, k], c = diem[i + 1, k1], d = diem[i, k1];
                    float hh = ((a.y + c.y) * 0.5f - tam.y + co * 0.6f) / (co * 1.2f);   // thấp (sát nước) sẫm, cao sáng
                    Color m = Color.Lerp(toi, sang, hh + 0.2f);
                    lm.Tam(a, b, c, m); lm.Tam(a, c, d, m);
                }
        }

        static void Bui(LuoiMau lm, Vector3 p, float co, System.Random rr)
        {
            Color xanh = Color.Lerp(new Color(0.22f, 0.56f, 0.22f), new Color(0.36f, 0.68f, 0.26f), (float)rr.NextDouble());
            for (int j = 0; j < 3; j++)
            {
                float a = j * 2.1f + (float)rr.NextDouble();
                Vector3 c = p + new Vector3(Mathf.Cos(a), 0.4f, Mathf.Sin(a)) * co * 0.5f;
                float s = co * (0.5f + (float)rr.NextDouble() * 0.3f);
                lm.lay = 0.2f;
                lm.Lang(c - Vector3.up * s * 0.4f, c + Vector3.up * s * 0.6f, s, s * 0.3f, 6, xanh);
            }
            lm.lay = 0;
        }

        static void BuiCo(LuoiMau lm, Vector3 p, System.Random rr)
        {
            Color goc = new(0.2f, 0.5f, 0.18f), ngon = Color.Lerp(new Color(0.52f, 0.82f, 0.3f), new Color(0.74f, 0.82f, 0.36f), (float)rr.NextDouble());
            for (int j = 0; j < 5; j++)
            {
                float a = (float)rr.NextDouble() * Mathf.PI * 2, cao = 0.8f + (float)rr.NextDouble() * 0.8f;
                Vector3 h = new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a)), ngang = Vector3.Cross(Vector3.up, h) * 0.16f;
                Vector3 g0 = p + h * (float)rr.NextDouble() * 0.6f;
                Vector3 dinh = g0 + Vector3.up * cao + h * cao * 0.3f;
                lm.Tam2(g0 - ngang, dinh, g0 + ngang, goc, ngon, goc, 0, 0.62f, 0);
            }
        }

        void TaoPhao()
        {
            var lm = new LuoiMau();
            float b = BangTau.NuaBanDo;
            for (float s = -b; s <= b; s += 110)
                foreach (var p in new[] { new Vector3(s, 0, -b), new Vector3(s, 0, b), new Vector3(-b, 0, s), new Vector3(b, 0, s) })
                {
                    if (KhoDao.Ve(lm, "Dao_Phao", 0, p, (p.x + p.z) * 0.01f, 1)) continue;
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
            // phao đèn hiệu quanh vùng chiếm (kit Blender Dao_MocChiem_*): 16 chiếc trên vòng, quay mặt vào tâm
            if (KhoDao.Co("Dao_MocChiem"))
            {
                var lm = new LuoiMau();
                for (int i = 0; i < 16; i++)
                {
                    float a = i * Mathf.PI * 2 / 16;
                    KhoDao.Ve(lm, "Dao_MocChiem", i, new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a)) * (TranDau.BanKinhChiem + 6.8f), a + Mathf.PI, 1);
                }
                var mg = new GameObject("MocChiem");
                mg.AddComponent<MeshFilter>().sharedMesh = lm.Tao("MocChiem");
                mg.AddComponent<MeshRenderer>().sharedMaterial = HieuUng.VatLieu("Dat");
            }
        }

        // ───────────────────────── mỗi khung (chỉ hình ảnh)

        static readonly int idTau = Shader.PropertyToID("_PH_Tau"), idTauHuong = Shader.PropertyToID("_PH_TauHuong"), idSoTau = Shader.PropertyToID("_PH_SoTau");
        readonly Vector4[] tauVT = new Vector4[12], tauHuong = new Vector4[12];

        void Update()
        {
            if (Application.isBatchMode) return;
            if (vong != null)
            {
                float c = TranDau.I != null ? TranDau.I.chiem.Value / 100f : 0;
                Color m = c > 0.01f ? Color.Lerp(Color.white, ShipNet.MauDoi[0], c) : c < -0.01f ? Color.Lerp(Color.white, ShipNet.MauDoi[1], -c) : Color.white;
                m.a = 0.42f + 0.2f * Mathf.Sin(Time.time * 2.6f);
                vong.startColor = vong.endColor = m;
            }
            // tàu → shader nước (lặng sóng quanh thân, bọt mạn/mũi) + gắn vệt bọt đuôi tàu nếu chưa có
            int n = 0;
            foreach (var s in ShipNet.TatCa)
            {
                if (s == null || s.S == null) continue;
                if (s.GetComponent<VetTau>() == null) HieuUng.GanVetTau(s.transform, s.S.L, s.S.B);
                if (s.chim.Value || n >= tauVT.Length) continue;
                var p = s.transform.position; var f = s.transform.forward; f.y = 0; f.Normalize();
                tauVT[n] = new Vector4(p.x, p.z, s.S.L * 0.5f, s.S.B * 0.5f);
                tauHuong[n] = new Vector4(f.x, f.z, Mathf.Clamp01(Mathf.Abs(s.tocDoNV.Value) / Mathf.Max(s.S.tocDo, 1)), 0);
                n++;
            }
            Shader.SetGlobalVectorArray(idTau, tauVT);
            Shader.SetGlobalVectorArray(idTauHuong, tauHuong);
            Shader.SetGlobalFloat(idSoTau, n);
        }

        void LateUpdate()
        {
            if (bien == null) return;
            var cam = Camera.main;
            if (cam == null) return;
            // biển bám camera, nhảy theo bước lưới gần nhất → sóng không "bơi" theo camera
            var p = cam.transform.position;
            bien.position = new Vector3(Mathf.Round(p.x / buocBien) * buocBien, 0, Mathf.Round(p.z / buocBien) * buocBien);
        }
    }
}
