using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace RubikWorld
{
    /// <summary>Bộ dựng lưới: gom mọi khối (hộp, trụ, vành, cầu, tứ giác) vào một mesh để vẽ một lần.
    /// uv0 = toạ độ vân (m / coVan) · uv1 = U1 (Khoi: ô atlas + kiểu phát sáng; Song: lá/bộ phận) · uv2 = U2 (gốc cây/cỏ).
    /// Màu khai báo sRGB rồi đổi sang tuyến tính (dự án dùng Linear).</summary>
    public class Luoi
    {
        public readonly List<Vector3> V = new();
        public readonly List<Vector3> N = new();
        public readonly List<Color> C = new();
        public readonly List<Vector2> UV = new(), UV1 = new(), UV2 = new();
        public readonly List<int> T = new();
        public Vector2 U1, U2;
        public int SoDinh => V.Count;

        public static Color Mau(string hex, float a = 1)
        {
            ColorUtility.TryParseHtmlString(hex, out var c);
            c = c.linear; c.a = a; return c;
        }

        /// <summary>Khoi: ô atlas (0 trắng · 1 vữa · 2 ngói · 3 lát đá · 4 nhựa đường · 5 gỗ · 6 gạch · 7 đá mài) + kiểu phát sáng.</summary>
        public Luoi O(int o, int kieu = 0) { U1 = new Vector2(o, kieu); return this; }

        int Dinh(Vector3 p, Vector3 n, Color c, Vector2 uv)
        {
            V.Add(p); N.Add(n); C.Add(c); UV.Add(uv); UV1.Add(U1); UV2.Add(U2);
            return V.Count - 1;
        }

        /// <summary>Tứ giác a-b-c-d xếp NGƯỢC chiều kim đồng hồ khi nhìn từ phía mặt trước (pháp tuyến = (d−a)×(b−a)).
        /// UV: u dọc a→b, v dọc a→d, đơn vị m / coVan.</summary>
        public void Tu(Vector3 a, Vector3 b, Vector3 c, Vector3 d, Color mau, float coVan = 2f, Vector3? phap = null)
        {
            Vector3 n = phap ?? Vector3.Cross(d - a, b - a).normalized;
            Vector3 eu = (b - a).normalized, ev = Vector3.Cross(eu, n);
            Vector2 U(Vector3 p) => new(Vector3.Dot(p - a, eu) / coVan, Vector3.Dot(p - a, ev) / coVan);
            int i0 = Dinh(a, n, mau, U(a)), i1 = Dinh(b, n, mau, U(b)), i2 = Dinh(c, n, mau, U(c)), i3 = Dinh(d, n, mau, U(d));
            // có pháp tuyến cho trước mà thứ tự đỉnh ngược → tự lật để mặt trước luôn nhìn theo pháp tuyến
            if (phap.HasValue && Vector3.Dot(Vector3.Cross(d - a, b - a), n) < 0) { T.Add(i0); T.Add(i1); T.Add(i2); T.Add(i0); T.Add(i2); T.Add(i3); }
            else { T.Add(i0); T.Add(i3); T.Add(i2); T.Add(i0); T.Add(i2); T.Add(i1); }
        }

        public void TamGiac(Vector3 a, Vector3 b, Vector3 c, Color mau, float coVan = 2f)
        {
            Vector3 n = Vector3.Cross(c - a, b - a).normalized;
            Vector3 eu = (b - a).normalized, ev = Vector3.Cross(eu, n);
            Vector2 U(Vector3 p) => new(Vector3.Dot(p - a, eu) / coVan, Vector3.Dot(p - a, ev) / coVan);
            int i0 = Dinh(a, n, mau, U(a)), i1 = Dinh(b, n, mau, U(b)), i2 = Dinh(c, n, mau, U(c));
            T.Add(i0); T.Add(i2); T.Add(i1);
        }

        /// <summary>Hộp tâm `tam`, cỡ `co`, xoay `q`. boDay = bỏ mặt đáy (đặt trên nền, đỡ tam giác).</summary>
        public void Hop(Vector3 tam, Vector3 co, Quaternion q, Color mau, float coVan = 2f, bool boDay = true, Color? mauNoc = null)
        {
            Vector3 h = co * 0.5f;
            Vector3 P(float x, float y, float z) => tam + q * new Vector3(x * h.x, y * h.y, z * h.z);
            Vector3 p000 = P(-1, -1, -1), p100 = P(1, -1, -1), p010 = P(-1, 1, -1), p110 = P(1, 1, -1);
            Vector3 p001 = P(-1, -1, 1), p101 = P(1, -1, 1), p011 = P(-1, 1, 1), p111 = P(1, 1, 1);
            Tu(p000, p100, p110, p010, mau, coVan);          // -z
            Tu(p101, p001, p011, p111, mau, coVan);          // +z
            Tu(p001, p000, p010, p011, mau, coVan);          // -x
            Tu(p100, p101, p111, p110, mau, coVan);          // +x
            Tu(p010, p110, p111, p011, mauNoc ?? mau, coVan); // nóc
            if (!boDay) Tu(p001, p101, p100, p000, mau, coVan);
        }

        public void Hop(Vector3 tam, Vector3 co, Color mau, float coVan = 2f, bool boDay = true) => Hop(tam, co, Quaternion.identity, mau, coVan, boDay);

        /// <summary>Hộp từ đáy: chân đặt tại `day` (giữa mặt đáy).</summary>
        public void HopDay(Vector3 day, Vector3 co, float yaw, Color mau, float coVan = 2f) =>
            Hop(day + Vector3.up * co.y * 0.5f, co, Quaternion.Euler(0, yaw, 0), mau, coVan);

        /// <summary>Trụ / nón cụt đứng: đáy tại `day`, bán kính r0 → r1, cao `cao`, `canh` cạnh. Pháp tuyến mượt.</summary>
        public void Tru(Vector3 day, float r0, float r1, float cao, int canh, Color mau, float coVan = 2f, bool napTren = true, Color? mauTren = null, Quaternion? q = null)
        {
            Quaternion R = q ?? Quaternion.identity;
            int goc = V.Count;
            float docN = (r0 - r1) / Mathf.Max(cao, 1e-3f);
            float chuVi = 2 * Mathf.PI * Mathf.Max(r0, r1);
            for (int k = 0; k <= canh; k++)
            {
                float a = k * 2 * Mathf.PI / canh, cs = Mathf.Cos(a), sn = Mathf.Sin(a);
                Vector3 n = R * new Vector3(cs, docN, sn).normalized;
                float u = chuVi * k / canh / coVan;
                Dinh(day + R * new Vector3(cs * r0, 0, sn * r0), n, mau, new Vector2(u, 0));
                Dinh(day + R * new Vector3(cs * r1, cao, sn * r1), n, mau, new Vector2(u, cao / coVan));
            }
            for (int k = 0; k < canh; k++)
            {
                int a = goc + k * 2;
                T.Add(a); T.Add(a + 1); T.Add(a + 3); T.Add(a); T.Add(a + 3); T.Add(a + 2);
            }
            if (napTren && r1 > 1e-3f) Dia(day + R * (Vector3.up * cao), 0, r1, canh, mauTren ?? mau, coVan, R);
        }

        /// <summary>Vành tròn phẳng (r0 = 0 → đĩa), mặt hướng lên theo q. UV phẳng theo thế giới (m / coVan).</summary>
        public void Dia(Vector3 tam, float r0, float r1, int canh, Color mau, float coVan = 2f, Quaternion? q = null, Color? mauNgoai = null)
        {
            Quaternion R = q ?? Quaternion.identity;
            Vector3 n = R * Vector3.up;
            int goc = V.Count;
            for (int k = 0; k <= canh; k++)
            {
                float a = -k * 2 * Mathf.PI / canh, cs = Mathf.Cos(a), sn = Mathf.Sin(a);
                Vector3 p0 = tam + R * new Vector3(cs * r0, 0, sn * r0), p1 = tam + R * new Vector3(cs * r1, 0, sn * r1);
                Dinh(p0, n, mau, new Vector2(p0.x, p0.z) / coVan);
                Dinh(p1, n, mauNgoai ?? mau, new Vector2(p1.x, p1.z) / coVan);
            }
            for (int k = 0; k < canh; k++)
            {
                int a = goc + k * 2;
                T.Add(a); T.Add(a + 1); T.Add(a + 3); T.Add(a); T.Add(a + 3); T.Add(a + 2);
            }
        }

        /// <summary>Cầu dẹt (elipxoit) tâm `tam`, bán trục `r`, `kinh` × `vi` ô. Pháp tuyến hướng tâm.</summary>
        public void Cau(Vector3 tam, Vector3 r, int kinh, int vi, Color mau, float viTu = 0, float viDen = 1, Quaternion? q = null)
        {
            Quaternion R = q ?? Quaternion.identity;
            int goc = V.Count;
            for (int j = 0; j <= vi; j++)
            {
                float t = Mathf.Lerp(viTu, viDen, (float)j / vi);
                float phi = t * Mathf.PI;                 // 0 đỉnh → π đáy
                float y = Mathf.Cos(phi), s = Mathf.Sin(phi);
                for (int k = 0; k <= kinh; k++)
                {
                    float a = -k * 2 * Mathf.PI / kinh;
                    Vector3 d = new(Mathf.Cos(a) * s, y, Mathf.Sin(a) * s);
                    Dinh(tam + R * Vector3.Scale(d, r), R * new Vector3(d.x / r.x, d.y / r.y, d.z / r.z).normalized, mau, new Vector2((float)k / kinh, t));
                }
            }
            for (int j = 0; j < vi; j++)
                for (int k = 0; k < kinh; k++)
                {
                    int a = goc + j * (kinh + 1) + k, b = a + kinh + 1;
                    T.Add(a); T.Add(b); T.Add(b + 1); T.Add(a); T.Add(b + 1); T.Add(a + 1);
                }
        }

        /// <summary>Ống nối 2 điểm (cành cây, khung xe, dây): nón cụt r0 → r1.</summary>
        public void Ong(Vector3 a, Vector3 b, float r0, float r1, int canh, Color mau, float coVan = 1f)
        {
            Vector3 d = b - a; float dai = d.magnitude;
            if (dai < 1e-4f) return;
            var q = Quaternion.FromToRotation(Vector3.up, d / dai);
            Tru(a, r0, r1, dai, canh, mau, coVan, false, null, q);
        }

        public void Gop(Luoi k)
        {
            int goc = V.Count;
            V.AddRange(k.V); N.AddRange(k.N); C.AddRange(k.C); UV.AddRange(k.UV); UV1.AddRange(k.UV1); UV2.AddRange(k.UV2);
            foreach (int t in k.T) T.Add(t + goc);
        }

        public Mesh Tao(string ten)
        {
            var m = new Mesh { name = ten };
            if (V.Count > 65000) m.indexFormat = IndexFormat.UInt32;
            m.SetVertices(V); m.SetNormals(N); m.SetColors(C);
            m.SetUVs(0, UV); m.SetUVs(1, UV1); m.SetUVs(2, UV2);
            m.SetTriangles(T, 0);
            m.RecalculateBounds();
            return m;
        }

        public GameObject Vat(Transform cha, string ten, Material vl, bool doBong = true, bool nhanBong = true)
        {
            var go = new GameObject(ten);
            go.transform.SetParent(cha, false);
            go.AddComponent<MeshFilter>().sharedMesh = Tao(ten);
            var r = go.AddComponent<MeshRenderer>();
            r.sharedMaterial = vl;
            r.shadowCastingMode = doBong ? ShadowCastingMode.On : ShadowCastingMode.Off;
            r.receiveShadows = nhanBong;
            return go;
        }

        public void Xoa() { V.Clear(); N.Clear(); C.Clear(); UV.Clear(); UV1.Clear(); UV2.Clear(); T.Clear(); }
    }
}
