using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace PhaoHam
{
    public enum LoaiSinhVat : byte { CaMap = 0, CaHeo = 1, CaVoiXanh = 2, CaVoiTrang = 3, CaNhaTang = 4, Megalodon = 5 }

    /// <summary>Hình dáng một loài (mọi số là phần của chiều dài L). Mũi ở +Z, đuôi ở −Z, gốc tọa độ = tâm thân.
    /// Cùng bảng số với Tools/art/sinhvat.py — sửa một bên thì sửa cả bên kia.</summary>
    public class DangSinhVat
    {
        public string ten, model;
        public float L;
        public float[] rong, cao, tamY;      // 9 điểm điều khiển t = 0 (mũi) … 1 (đuôi)
        public Color lung, bung, ma = new Color(1f, 0.62f, 0.70f);
        public bool coMa, duoiNgang, coHam;
        public float vayLungCao, vayLungT, vayLungDai, vayLungNghieng;   // vây lưng
        public float vayNgucDai, vayNgucT;                                 // vây ngực
        public float duoiRong;                                             // sải đuôi
        public float matT, matCo, matGoc;                                  // mắt: vị trí, cỡ, góc trên thân (độ)
        public float bienDo, tanSo, soSong;                                // uốn thân khi bơi
        public float hamT = 0.2f;                                          // bản lề hàm dưới
    }

    /// <summary>Mô hình sinh vật biển. Ưu tiên FBX chi tiết sát thật trong Resources/SinhVat/ (Tools/art/sinhvat.py:
    /// vây lưỡi liềm, khe mang, rãnh họng, đốm da, nếp nhăn…); thiếu thì dựng bản đơn giản bằng mã lúc chạy
    /// (cùng kích thước, hướng, màu) — game không bao giờ thiếu model. Mỗi con kèm bản sao lưới làm bóng trên mặt biển.</summary>
    public static class SinhVatHinh
    {
        static Color C(float r, float g, float b) => new Color(r, g, b);

        public static readonly DangSinhVat[] Bang =
        {
            new DangSinhVat { ten = "Cá mập", model = "SV_CaMap", L = 6.854f,
                rong = new[] { 0f, .07f, .10f, .11f, .10f, .08f, .055f, .035f, .02f },
                cao  = new[] { 0f, .08f, .12f, .13f, .12f, .09f, .06f, .04f, .025f },
                tamY = new[] { -.01f, 0f, .01f, .01f, .005f, 0f, 0f, 0f, 0f },
                lung = C(.40f, .45f, .50f), bung = C(.95f, .95f, .93f), duoiNgang = false, coHam = true,
                vayLungCao = .2f, vayLungT = .36f, vayLungDai = .16f, vayLungNghieng = .1f, vayNgucDai = .2f, vayNgucT = .3f,
                duoiRong = .32f, matT = .105f, matCo = .0085f, matGoc = 12, bienDo = .062f, tanSo = 4.236f, soSong = .618f },
            new DangSinhVat { ten = "Cá heo", model = "SV_CaHeo", L = 4.236f,
                rong = new[] { .012f, .03f, .09f, .11f, .10f, .08f, .05f, .03f, .015f },
                cao  = new[] { .012f, .035f, .11f, .13f, .12f, .09f, .055f, .03f, .015f },
                tamY = new[] { -.03f, -.02f, 0f, .01f, .01f, 0f, 0f, 0f, 0f },
                lung = C(.36f, .40f, .46f), bung = C(.93f, .92f, .93f), duoiNgang = true,
                vayLungCao = .12f, vayLungT = .44f, vayLungDai = .14f, vayLungNghieng = .1f, vayNgucDai = .14f, vayNgucT = .3f,
                duoiRong = .32f, matT = .165f, matCo = .011f, matGoc = -4, bienDo = .062f, tanSo = 6.854f, soSong = .5f },
            new DangSinhVat { ten = "Cá voi xanh", model = "SV_CaVoiXanh", L = 26f,
                rong = new[] { .03f, .075f, .095f, .10f, .095f, .08f, .055f, .03f, .012f },
                cao  = new[] { .025f, .06f, .08f, .085f, .08f, .068f, .048f, .028f, .012f },
                tamY = new[] { -.01f, 0f, 0f, 0f, 0f, 0f, 0f, 0f, 0f },
                lung = C(.40f, .48f, .58f), bung = C(.55f, .62f, .70f), duoiNgang = true,
                vayLungCao = .03f, vayLungT = .72f, vayLungDai = .05f, vayLungNghieng = .02f, vayNgucDai = .16f, vayNgucT = .28f,
                duoiRong = .26f, matT = .21f, matCo = .005f, matGoc = -38, bienDo = .038f, tanSo = 1.618f, soSong = .5f },
            new DangSinhVat { ten = "Cá voi trắng", model = "SV_CaVoiTrang", L = 4.236f,
                rong = new[] { .04f, .11f, .13f, .135f, .125f, .10f, .065f, .035f, .015f },
                cao  = new[] { .05f, .13f, .14f, .14f, .13f, .10f, .065f, .035f, .015f },
                tamY = new[] { 0f, .02f, .01f, 0f, 0f, 0f, 0f, 0f, 0f },
                lung = C(.93f, .93f, .89f), bung = C(.96f, .96f, .93f), duoiNgang = true,
                vayLungCao = .025f, vayLungT = .5f, vayLungDai = .14f, vayLungNghieng = 0f, vayNgucDai = .13f, vayNgucT = .3f,
                duoiRong = .3f, matT = .14f, matCo = .01f, matGoc = -8, bienDo = .062f, tanSo = 4.236f, soSong = .5f },
            new DangSinhVat { ten = "Cá nhà táng", model = "SV_CaNhaTang", L = 16f,
                rong = new[] { .07f, .095f, .10f, .10f, .095f, .08f, .055f, .03f, .012f },
                cao  = new[] { .10f, .12f, .12f, .115f, .10f, .08f, .055f, .03f, .012f },
                tamY = new[] { .02f, .02f, .01f, 0f, 0f, 0f, 0f, 0f, 0f },
                lung = C(.27f, .27f, .30f), bung = C(.36f, .36f, .39f), duoiNgang = true,
                vayLungCao = .035f, vayLungT = .62f, vayLungDai = .08f, vayLungNghieng = .01f, vayNgucDai = .08f, vayNgucT = .32f,
                duoiRong = .28f, matT = .31f, matCo = .006f, matGoc = -40, bienDo = .038f, tanSo = 2.618f, soSong = .5f },
            new DangSinhVat { ten = "Megalodon", model = "SV_Megalodon", L = 26f,
                rong = new[] { 0f, .09f, .13f, .14f, .13f, .10f, .07f, .04f, .02f },
                cao  = new[] { 0f, .10f, .15f, .16f, .14f, .11f, .07f, .045f, .025f },
                tamY = new[] { -.01f, 0f, .01f, .01f, .005f, 0f, 0f, 0f, 0f },
                lung = C(.30f, .33f, .37f), bung = C(.90f, .89f, .86f), duoiNgang = false, coHam = true,
                vayLungCao = .17f, vayLungT = .36f, vayLungDai = .16f, vayLungNghieng = .1f, vayNgucDai = .2f, vayNgucT = .3f,
                duoiRong = .3f, matT = .1f, matCo = .0075f, matGoc = 12, bienDo = .038f, tanSo = 2.618f, soSong = .618f },
        };

        public static DangSinhVat Dang(LoaiSinhVat l) => Bang[(int)l];

        // ───────────── nội suy hồ sơ thân
        public static float Mau(float[] a, float t)
        {
            float x = Mathf.Clamp01(t) * (a.Length - 1);
            int i = Mathf.Min((int)x, a.Length - 2);
            float u = x - i; u = u * u * (3 - 2 * u);
            return Mathf.Lerp(a[i], a[i + 1], u);
        }

        /// <summary>Điểm trên mặt thân ở vị trí t (0 mũi … 1 đuôi), góc a (rad, 0 = bên phải +X, π/2 = lưng).</summary>
        public static Vector3 DiemThan(DangSinhVat d, float t, float a)
        {
            float L = d.L;
            return new Vector3(Mau(d.rong, t) * Mathf.Cos(a) * L, (Mau(d.tamY, t) + Mau(d.cao, t) * Mathf.Sin(a)) * L, L * 0.5f - t * L);
        }

        // ───────────── bộ dựng lưới
        class Luoi
        {
            public readonly List<Vector3> v = new();
            public readonly List<Color> c = new();
            public readonly List<int> tri = new();
            public int Dinh(Vector3 p, Color m) { v.Add(p); c.Add(m); return v.Count - 1; }
            public void Tam(int a, int b, int d) { tri.Add(a); tri.Add(b); tri.Add(d); }

            /// <summary>Tam giác phẳng (đỉnh riêng → pháp tuyến phẳng, kiểu low-poly).</summary>
            public void TamPhang(Vector3 a, Vector3 b, Vector3 d, Color m) => Tam(Dinh(a, m), Dinh(b, m), Dinh(d, m));

            /// <summary>Tam giác phẳng quay mặt ra xa điểm `tam` (tự sửa chiều quấn).</summary>
            public void TamRa(Vector3 a, Vector3 b, Vector3 d, Vector3 tam, Color m)
            {
                if (Vector3.Dot(Vector3.Cross(b - a, d - a), (a + b + d) / 3 - tam) < 0) (b, d) = (d, b);
                TamPhang(a, b, d, m);
            }

            /// <summary>Vây: lăng trụ tam giác mỏng (gốc trước, gốc sau, ngọn), dày `day`.</summary>
            public void Vay(Vector3 g1, Vector3 g2, Vector3 ngon, Vector3 phap, float day, Color m)
            {
                Vector3 o = phap.normalized * day * 0.5f, tam = (g1 + g2 + ngon) / 3;
                Vector3 a1 = g1 + o, b1 = g2 + o, c1 = ngon + o * 0.236f, a2 = g1 - o, b2 = g2 - o, c2 = ngon - o * 0.236f;
                TamRa(a1, b1, c1, tam, m); TamRa(a2, c2, b2, tam, m);
                foreach (var (p, q, r, s) in new[] { (a1, a2, b2, b1), (b1, b2, c2, c1), (c1, c2, a2, a1) })
                { TamRa(p, q, r, tam, m); TamRa(p, r, s, tam, m); }
            }

            /// <summary>Tứ giác hai mặt (nhìn từ phía nào cũng thấy).</summary>
            public void TuGiac(Vector3 a, Vector3 b, Vector3 d, Vector3 e, Color m)
            {
                int i0 = Dinh(a, m), i1 = Dinh(b, m), i2 = Dinh(d, m), i3 = Dinh(e, m);
                Tam(i0, i1, i2); Tam(i0, i2, i3);
                int j0 = Dinh(a, m), j1 = Dinh(b, m), j2 = Dinh(d, m), j3 = Dinh(e, m);
                Tam(j0, j2, j1); Tam(j0, j3, j2);
            }

            public void Cau(Vector3 tam, float r, Color m, int kinh = 8, int vi = 6)
            {
                int goc = v.Count;
                for (int i = 0; i <= vi; i++)
                {
                    float phi = Mathf.PI * i / vi;
                    for (int j = 0; j < kinh; j++)
                    {
                        float th = 2 * Mathf.PI * j / kinh;
                        Dinh(tam + r * new Vector3(Mathf.Sin(phi) * Mathf.Cos(th), Mathf.Cos(phi), Mathf.Sin(phi) * Mathf.Sin(th)), m);
                    }
                }
                for (int i = 0; i < vi; i++)
                    for (int j = 0; j < kinh; j++)
                    {
                        int a = goc + i * kinh + j, b = goc + i * kinh + (j + 1) % kinh;
                        int d = a + kinh, e = b + kinh;
                        Tam(a, b, d); Tam(b, e, d);
                    }
            }

            public Mesh TaoMesh(string ten)
            {
                var m = new Mesh { name = ten };
                // màu khai báo sRGB → tuyến tính (dự án Linear), khớp vertex color trong FBX của sinhvat.py
                if (QualitySettings.activeColorSpace == ColorSpace.Linear) for (int i = 0; i < c.Count; i++) c[i] = c[i].linear;
                m.SetVertices(v); m.SetColors(c); m.SetTriangles(tri, 0);
                m.RecalculateNormals(); m.RecalculateBounds();
                // khung bao nới rộng: thân uốn trong shader không bị cắt khi ra rìa màn hình
                var b = m.bounds; b.Expand(new Vector3(b.size.z * 0.236f, b.size.z * 0.236f, 0)); m.bounds = b;
                return m;
            }
        }

        static readonly Dictionary<int, (Mesh than, Mesh ham, Vector3 banLe)> cacheLuoi = new();

        /// <summary>Lưới thân (+ hàm dưới nếu có). `chiTiet` 0 = điện thoại, 1 = PC.</summary>
        public static (Mesh than, Mesh ham, Vector3 banLe) LayLuoi(LoaiSinhVat loai, int chiTiet)
        {
            int khoa = (int)loai * 2 + chiTiet;
            if (cacheLuoi.TryGetValue(khoa, out var r) && r.than != null) return r;
            r = Dung(Dang(loai), chiTiet);
            cacheLuoi[khoa] = r;
            return r;
        }

        static (Mesh, Mesh, Vector3) Dung(DangSinhVat d, int chiTiet)
        {
            var g = new Luoi();
            float L = d.L;
            int N = chiTiet > 0 ? 21 : 13, M = chiTiet > 0 ? 12 : 8;

            // thân: vòng elip nối nhau; màu lưng→bụng theo góc (tô bóng ngược kiểu cá thật, tươi kiểu hoạt hình)
            Vector3 maPhai = DiemThan(d, d.matT + 0.05f, -0.45f), maTrai = maPhai; maTrai.x = -maTrai.x;
            for (int i = 0; i < N; i++)
            {
                float t = i / (float)(N - 1);
                for (int j = 0; j < M; j++)
                {
                    float a = 2 * Mathf.PI * j / M;
                    Vector3 p = DiemThan(d, t, a);
                    float s = Mathf.Sin(a);
                    Color m = Color.Lerp(d.bung, d.lung, Mathf.SmoothStep(0, 1, Mathf.InverseLerp(-0.35f, 0.3f, s)));
                    if (d.coMa)
                    {
                        float k = Mathf.Min((p - maPhai).magnitude, (p - maTrai).magnitude) / (0.06f * L);
                        if (k < 1) m = Color.Lerp(d.ma, m, k * k);
                    }
                    g.Dinh(p, m);
                }
            }
            for (int i = 0; i < N - 1; i++)
                for (int j = 0; j < M; j++)
                {
                    int a = i * M + j, b = i * M + (j + 1) % M, c = a + M, e = b + M;
                    g.Tam(a, c, b); g.Tam(b, c, e);
                }
            // nắp mũi và đuôi
            int mui = g.Dinh(new Vector3(0, Mau(d.tamY, 0) * L, L * 0.5f + 0.01f * L), Color.Lerp(d.lung, d.bung, 0.5f));
            int duoi = g.Dinh(new Vector3(0, Mau(d.tamY, 1) * L, -L * 0.5f - 0.005f * L), d.lung);
            for (int j = 0; j < M; j++)
            {
                g.Tam(mui, j, (j + 1) % M);
                int o = (N - 1) * M;
                g.Tam(duoi, o + (j + 1) % M, o + j);
            }

            float day = 0.012f * L;
            // vây lưng
            {
                float t0 = d.vayLungT - d.vayLungDai * 0.5f, t1 = d.vayLungT + d.vayLungDai * 0.5f;
                Vector3 g1 = DiemThan(d, t0, Mathf.PI / 2) - Vector3.up * 0.01f * L, g2 = DiemThan(d, t1, Mathf.PI / 2) - Vector3.up * 0.01f * L;
                Vector3 ngon = DiemThan(d, t1 + d.vayLungNghieng, Mathf.PI / 2) + Vector3.up * d.vayLungCao * L;
                g.Vay(g1, g2, ngon, Vector3.right, day, d.lung);
            }
            // vây ngực hai bên
            foreach (float ben in new[] { 1f, -1f })
            {
                float t = d.vayNgucT, len = d.vayNgucDai * L;
                Vector3 g1 = DiemThan(d, t - 0.03f, -0.5f), g2 = DiemThan(d, t + 0.04f, -0.5f);
                g1.x *= ben * 0.9f; g2.x *= ben * 0.9f;
                Vector3 ngon = (g1 + g2) * 0.5f + new Vector3(ben * len * 0.8f, -len * 0.45f, -len * 0.55f);
                g.Vay(g1, g2, ngon, Vector3.Cross(g2 - g1, ngon - g1), day, Color.Lerp(d.lung, d.bung, 0.382f));
            }
            // đuôi
            {
                Vector3 goc = new Vector3(0, Mau(d.tamY, 0.97f) * L, L * 0.5f - 0.97f * L);
                float r = d.duoiRong * L;
                if (d.duoiNgang)
                    foreach (float ben in new[] { 1f, -1f })   // đuôi nằm ngang (cá heo, cá voi): uốn lên xuống
                        g.Vay(goc + Vector3.forward * 0.03f * L, goc - Vector3.forward * 0.03f * L,
                              goc + new Vector3(ben * r * 0.5f, 0, -r * 0.42f), Vector3.up, day, d.lung);
                else
                {   // đuôi đứng (cá mập): thùy trên to hơn thùy dưới
                    g.Vay(goc + Vector3.forward * 0.04f * L, goc - Vector3.forward * 0.02f * L, goc + new Vector3(0, r * 0.62f, -r * 0.5f), Vector3.right, day, d.lung);
                    g.Vay(goc + Vector3.forward * 0.03f * L, goc - Vector3.forward * 0.02f * L, goc + new Vector3(0, -r * 0.38f, -r * 0.3f), Vector3.right, day, Color.Lerp(d.lung, d.bung, 0.5f));
                }
            }
            // mắt to: lòng trắng + con ngươi đen + đốm sáng
            int kinh = chiTiet > 0 ? 10 : 6, vi = chiTiet > 0 ? 6 : 4;
            foreach (float ben in new[] { 1f, -1f })
            {
                Vector3 p = DiemThan(d, d.matT, d.matGoc * Mathf.Deg2Rad); p.x *= ben;
                Vector3 ra = new Vector3(ben, 0.2f, 0.25f).normalized;
                float r = d.matCo * L;
                g.Cau(p + ra * r * 0.25f, r, Color.white, kinh, vi);
                g.Cau(p + ra * r * 0.72f + Vector3.forward * r * 0.1f, r * 0.618f, new Color(0.05f, 0.05f, 0.08f), kinh, vi);
                g.Cau(p + ra * r * 1.2f + new Vector3(0, r * 0.25f, r * 0.2f), r * 0.236f, Color.white, 6, 4);
            }

            Mesh ham = null; Vector3 banLe = Vector3.zero;
            if (d.coHam)
            {
                // răng hàm trên (trắng) dưới đầu
                Color trang = new Color(1, 0.98f, 0.92f), mieng = new Color(0.62f, 0.14f, 0.18f);
                for (int k = 0; k < 7; k++)
                {
                    float t = 0.05f + k * 0.022f;
                    foreach (float ben in new[] { 1f, -1f })
                    {
                        Vector3 p = DiemThan(d, t, -1.2f); p.x *= ben;
                        float rr = 0.012f * L;
                        g.TamPhang(p + Vector3.forward * rr, p - Vector3.forward * rr, p + Vector3.down * rr * 2.2f, trang);
                        g.TamPhang(p - Vector3.forward * rr, p + Vector3.forward * rr, p + Vector3.down * rr * 2.2f, trang);
                    }
                }
                // hàm dưới: khối nêm trong hệ tọa độ bản lề (xoay quanh trục X để há miệng)
                banLe = DiemThan(d, d.hamT, -Mathf.PI / 2) + Vector3.up * 0.03f * L;
                var h = new Luoi();
                const int S = 5;
                int[,] vong = new int[S, 5];
                for (int i = 0; i < S; i++)
                {
                    float t = Mathf.Lerp(d.hamT, 0.06f, i / (float)(S - 1));
                    float rr = Mau(d.rong, t) * L * 0.86f, sau = Mau(d.cao, d.hamT) * L * Mathf.Lerp(0.42f, 0.16f, i / (float)(S - 1));
                    float z = (L * 0.5f - t * L) - banLe.z;
                    vong[i, 0] = h.Dinh(new Vector3(rr, 0, z), mieng);
                    vong[i, 1] = h.Dinh(new Vector3(rr * 0.8f, -sau * 0.62f, z), d.bung);
                    vong[i, 2] = h.Dinh(new Vector3(0, -sau, z), d.bung);
                    vong[i, 3] = h.Dinh(new Vector3(-rr * 0.8f, -sau * 0.62f, z), d.bung);
                    vong[i, 4] = h.Dinh(new Vector3(-rr, 0, z), mieng);
                }
                for (int i = 0; i < S - 1; i++)
                {
                    for (int j = 0; j < 4; j++) { h.Tam(vong[i, j], vong[i + 1, j], vong[i, j + 1]); h.Tam(vong[i, j + 1], vong[i + 1, j], vong[i + 1, j + 1]); }
                    // lòng miệng (đỏ) phía trên
                    var a = h.v[vong[i, 0]]; var b = h.v[vong[i, 4]]; var c2 = h.v[vong[i + 1, 4]]; var e = h.v[vong[i + 1, 0]];
                    h.TuGiac(a, e, c2, b, mieng);
                }
                for (int j = 1; j < 4; j++)   // bịt hai đầu hàm
                    foreach (int i in new[] { 0, S - 1 })
                        { Color m = d.bung; Vector3 a = h.v[vong[i, 0]], b = h.v[vong[i, j]], c2 = h.v[vong[i, j + 1]]; h.TamPhang(a, b, c2, m); h.TamPhang(a, c2, b, m); }
                for (int i = 0; i < S - 1; i++)
                    foreach (int j in new[] { 0, 4 })
                    {
                        Vector3 p = (h.v[vong[i, j]] + h.v[vong[i + 1, j]]) * 0.5f;
                        float rr = 0.011f * L;
                        h.TamPhang(p + Vector3.forward * rr, p - Vector3.forward * rr, p + Vector3.up * rr * 2f, trang);
                        h.TamPhang(p - Vector3.forward * rr, p + Vector3.forward * rr, p + Vector3.up * rr * 2f, trang);
                    }
                ham = h.TaoMesh(d.model + "_Ham");
            }
            return (g.TaoMesh(d.model), ham, banLe);
        }

        // ───────────── vật liệu
        static Material vl;
        public static Material VatLieu()
        {
            if (vl != null) return vl;
            vl = Resources.Load<Material>("SinhVat/SinhVat");
            if (vl == null)
            {
                var sh = Shader.Find("PhaoHam/SinhVat");
                if (sh != null) vl = new Material(sh);
                else
                {   // chưa chạy XayDung: dùng shader màu-theo-đỉnh của đảo (không uốn thân)
                    Debug.LogWarning("[PH] thiếu vật liệu SinhVat — chạy menu Pháo Hạm/Dựng lại");
                    vl = new Material(HieuUng.VatLieu("Dat"));
                }
            }
            return vl;
        }

        /// <summary>Một mô hình sinh vật hoàn chỉnh. Trả về gốc, hàm dưới (có thể null) và các renderer.</summary>
        public class MoHinh
        {
            public Transform goc, ham;
            public Renderer[] renderers;
            public Renderer[] bongs = new Renderer[0];   // bóng in hình con vật trên mặt biển (PhaoHam/SinhVatBong)
            public DangSinhVat dang;
            MaterialPropertyBlock mpb;
            float tanSo = -1, damCu = -1;
            bool hien = true;

            public void DatBoi(float tanSo, float bienDoNhan = 1)
            {
                if (Mathf.Approximately(tanSo, this.tanSo)) return;
                this.tanSo = tanSo;
                mpb ??= new MaterialPropertyBlock();
                foreach (var r in renderers)
                {
                    if (r == null) continue;
                    bool laHam = ham != null && r.transform == ham;
                    r.GetPropertyBlock(mpb);
                    mpb.SetFloat("_DaiThan", dang.L);
                    mpb.SetFloat("_BienDo", laHam ? 0 : dang.bienDo * bienDoNhan);
                    mpb.SetFloat("_TanSo", tanSo);
                    mpb.SetFloat("_SoSong", dang.soSong);
                    mpb.SetFloat("_Truc", dang.duoiNgang ? 1 : 0);
                    mpb.SetFloat("_Pha", (goc.GetInstanceID() & 255) * 0.0618f);
                    r.SetPropertyBlock(mpb);
                }
                foreach (var r in bongs)
                {
                    if (r == null) continue;
                    r.GetPropertyBlock(mpb);
                    mpb.SetFloat("_DaiThan", dang.L);
                    mpb.SetFloat("_BienDo", dang.bienDo * bienDoNhan);
                    mpb.SetFloat("_TanSo", tanSo);
                    mpb.SetFloat("_SoSong", dang.soSong);
                    mpb.SetFloat("_Truc", dang.duoiNgang ? 1 : 0);
                    mpb.SetFloat("_Pha", (goc.GetInstanceID() & 255) * 0.0618f);
                    r.SetPropertyBlock(mpb);
                }
            }

            public void Hien(bool b)
            {
                hien = b;
                foreach (var r in renderers) if (r != null && r.enabled != b) r.enabled = b;
                if (!b) foreach (var r in bongs) if (r != null) r.enabled = false;
                if (!b) damCu = -1;
            }

            /// <summary>Độ đậm bóng trên mặt biển (0 = tắt).</summary>
            public void DatDam(float dam)
            {
                if (!hien) dam = 0;
                if (Mathf.Abs(dam - damCu) < 0.01f) return;
                damCu = dam;
                mpb ??= new MaterialPropertyBlock();
                foreach (var r in bongs)
                {
                    if (r == null) continue;
                    r.enabled = dam > 0.01f;
                    if (!r.enabled) continue;
                    r.GetPropertyBlock(mpb);
                    mpb.SetFloat("_Dam", dam);
                    r.SetPropertyBlock(mpb);
                }
            }

            /// <summary>Bóng theo độ sâu `y` (tâm thân): nổi hẳn lên thì không bóng (thấy thân thật),
            /// lặn sát mặt nước đậm nhất, càng sâu càng nhạt. `nhan` để megalodon đậm hơn.</summary>
            public void CapNhatBong(float y, float nhan = 1)
            {
                float c = 0; foreach (var x in dang.cao) c = Mathf.Max(c, x);
                c = Mathf.Max(c * dang.L, 0.3f);
                float sau = -y;
                float dam = 0.5f * nhan * Mathf.SmoothStep(0, 1, (sau - c * 0.3f) / (c * 1.2f))
                          * (1 - Mathf.SmoothStep(0, 1, (sau - dang.L * 0.4f) / (dang.L * 0.8f)));
                DatDam(Mathf.Clamp01(dam));
            }
        }

        public static MoHinh Tao(LoaiSinhVat loai, Transform cha)
        {
            var d = Dang(loai);
            var mh = new MoHinh { dang = d };
            bool dt = Game.LaDienThoai;
            var mat = VatLieu();
            var pf = Resources.Load<GameObject>("SinhVat/" + d.model);
            GameObject g;
            if (pf != null)
            {   // FBX từ Blender (sinhvat.py): màu nằm trong vertex color
                g = Object.Instantiate(pf, cha, false);
                foreach (var r in g.GetComponentsInChildren<Renderer>())
                {
                    var ms = new Material[r.sharedMaterials.Length];
                    for (int i = 0; i < ms.Length; i++) ms[i] = mat;
                    r.sharedMaterials = ms;
                }
                foreach (var t in g.GetComponentsInChildren<Transform>()) if (t.name.EndsWith("_Ham")) mh.ham = t;
            }
            else
            {
                var (than, ham, banLe) = LayLuoi(loai, dt ? 0 : 1);
                g = new GameObject(d.model);
                g.transform.SetParent(cha, false);
                g.AddComponent<MeshFilter>().sharedMesh = than;
                g.AddComponent<MeshRenderer>().sharedMaterial = mat;
                if (ham != null)
                {
                    var h = new GameObject(d.model + "_Ham");
                    h.transform.SetParent(g.transform, false);
                    h.transform.localPosition = banLe;
                    h.AddComponent<MeshFilter>().sharedMesh = ham;
                    h.AddComponent<MeshRenderer>().sharedMaterial = mat;
                    mh.ham = h.transform;
                }
            }
            g.name = "Model";
            mh.goc = g.transform;
            mh.renderers = g.GetComponentsInChildren<Renderer>();
            // bóng dưới nước: nhân bản lưới thân (không hàm) với vật liệu bóng
            var vlb = VatLieuBong();
            if (vlb != null)
            {
                var ds = new List<Renderer>();
                foreach (var r in mh.renderers)
                {
                    if (mh.ham != null && r.transform == mh.ham) continue;
                    var mf = r.GetComponent<MeshFilter>();
                    if (mf == null || mf.sharedMesh == null) continue;
                    var b = new GameObject("BongNuoc");
                    b.transform.SetParent(r.transform, false);
                    b.AddComponent<MeshFilter>().sharedMesh = mf.sharedMesh;
                    var br = b.AddComponent<MeshRenderer>();
                    br.sharedMaterial = vlb;
                    br.shadowCastingMode = ShadowCastingMode.Off; br.receiveShadows = false;
                    br.lightProbeUsage = LightProbeUsage.Off; br.reflectionProbeUsage = ReflectionProbeUsage.Off;
                    br.enabled = false;
                    ds.Add(br);
                }
                mh.bongs = ds.ToArray();
            }
            foreach (var r in mh.renderers)
            {
                r.shadowCastingMode = dt ? ShadowCastingMode.Off : ShadowCastingMode.On;
                r.receiveShadows = !dt;
                r.lightProbeUsage = LightProbeUsage.Off; r.reflectionProbeUsage = ReflectionProbeUsage.Off;
            }
            mh.DatBoi(d.tanSo);
            return mh;
        }

        static Material vlBong;
        static bool daTimBong;
        static Material VatLieuBong()
        {
            if (daTimBong) return vlBong;
            daTimBong = true;
            var goc = Resources.Load<Material>("SinhVat/SinhVatBong");
            if (goc != null) vlBong = new Material(goc);
            else { var sh = Shader.Find("PhaoHam/SinhVatBong"); if (sh != null) vlBong = new Material(sh); }
            if (vlBong == null) { Debug.LogWarning("[PH] thiếu vật liệu SinhVatBong — chạy Pháo Hạm/Dựng lại"); return null; }
            var nuoc = Resources.Load<Material>("VatLieu/Nuoc");   // khớp độ cao sóng với mặt nước
            if (nuoc != null && nuoc.HasProperty("_BienDo")) vlBong.SetFloat("_BienDoSong", nuoc.GetFloat("_BienDo"));
            return vlBong;
        }

        // ───────────── bóng đen dưới nước (quad mờ dùng vật liệu khói "HatMo" có sẵn)
        static Mesh quadBong;
        public static Transform TaoBong(Transform cha)
        {
            if (quadBong == null)
            {
                quadBong = new Mesh { name = "BongSinhVat" };
                quadBong.SetVertices(new List<Vector3> { new(-0.5f, 0, -0.5f), new(-0.5f, 0, 0.5f), new(0.5f, 0, 0.5f), new(0.5f, 0, -0.5f) });
                quadBong.SetUVs(0, new List<Vector2> { new(0, 0), new(0, 1), new(1, 1), new(1, 0) });
                var c = new Color(0.01f, 0.05f, 0.09f, 1);
                quadBong.SetColors(new List<Color> { c, c, c, c });
                quadBong.SetTriangles(new[] { 0, 1, 2, 0, 2, 3 }, 0);
                quadBong.RecalculateBounds();
            }
            var g = new GameObject("Bong");
            g.transform.SetParent(cha, false);
            g.AddComponent<MeshFilter>().sharedMesh = quadBong;
            var mr = g.AddComponent<MeshRenderer>();
            mr.sharedMaterial = HieuUng.VatLieu("HatMo");
            mr.shadowCastingMode = ShadowCastingMode.Off; mr.receiveShadows = false;
            return g.transform;
        }

        /// <summary>Đặt bóng nằm sát mặt nước dưới sinh vật; độ đậm = `dam` (0…1).</summary>
        public static void DatBong(Transform bong, Vector3 viTri, float yaw, float rong, float dai, float dam, MaterialPropertyBlock mpb)
        {
            if (bong == null) return;
            var r = bong.GetComponent<MeshRenderer>();
            r.enabled = dam > 0.01f;
            if (!r.enabled) return;
            bong.SetPositionAndRotation(new Vector3(viTri.x, 0.42f, viTri.z), Quaternion.Euler(0, yaw, 0));
            bong.localScale = new Vector3(rong, 1, dai);
            r.GetPropertyBlock(mpb);
            mpb.SetColor("_Mau", new Color(1, 1, 1, dam));
            r.SetPropertyBlock(mpb);
        }
    }
}
