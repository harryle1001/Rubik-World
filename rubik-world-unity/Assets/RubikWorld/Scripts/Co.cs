using System.Collections.Generic;
using UnityEngine;

namespace RubikWorld
{
    /// <summary>Thảm cỏ + hoa dại lay gió quanh camera: chia ô 16 m, dựng lười khi camera tới gần, bỏ khi đi xa.
    /// Mỗi bụi 3 lá (mỗi lá 2 đốt + ngọn = 3 tam giác), 3 % bụi có hoa. Một ô = 1 draw call, không đổ bóng.
    /// PC: bán kính 42 m, bước 0,382 m · Điện thoại: 26 m, bước 0,618 m.</summary>
    public class Co : MonoBehaviour
    {
        public const float O = 16;
        public float banKinh = 42, buoc = 0.382f;
        public System.Func<float, float, bool> LaCo;      // (web x, z) → có cỏ
        public System.Func<float, float, float> NenCo;    // (web x, z) → độ cao gốc cỏ
        readonly Dictionary<Vector2Int, GameObject> o = new();
        readonly Queue<Vector2Int> cho = new();
        readonly HashSet<Vector2Int> dangCho = new();
        Material vl;
        static readonly int idXa = Shader.PropertyToID("_RW_CoXa");

        static readonly string[] HOA = { "#fbfaf2", "#f6d24a", "#f3a6c6", "#b9a0e8", "#ffffff", "#f08a3c" };

        void Start() { vl = VL.Lay("Co"); }

        void Update()
        {
            var cam = Camera.main; if (cam == null || LaCo == null) return;
            Shader.SetGlobalFloat(idXa, banKinh);
            Vector3 c = cam.transform.position;
            int r = Mathf.CeilToInt(banKinh / O) + 1;
            var tam = new Vector2Int(Mathf.FloorToInt(c.x / O), Mathf.FloorToInt(c.z / O));
            // camera bay cao → cỏ không còn thấy rõ, bỏ hết
            bool thap = c.y < 34;
            for (int x = -r; x <= r; x++)
                for (int z = -r; z <= r; z++)
                {
                    var k = new Vector2Int(tam.x + x, tam.y + z);
                    float dx = Mathf.Max(0, Mathf.Abs((k.x + 0.5f) * O - c.x) - O * 0.5f), dz = Mathf.Max(0, Mathf.Abs((k.y + 0.5f) * O - c.z) - O * 0.5f);
                    bool can = thap && dx * dx + dz * dz < banKinh * banKinh;
                    if (can && !o.ContainsKey(k) && dangCho.Add(k)) cho.Enqueue(k);
                }
            // dựng tối đa 1 ô mỗi khung (không khựng)
            for (int n = 0; n < 1 && cho.Count > 0; n++) { var k = cho.Dequeue(); dangCho.Remove(k); if (!o.ContainsKey(k)) o[k] = DungO(k); }
            // bỏ ô ở xa
            var bo = new List<Vector2Int>();
            foreach (var kv in o)
            {
                float dx = (kv.Key.x + 0.5f) * O - c.x, dz = (kv.Key.y + 0.5f) * O - c.z;
                if (!thap || dx * dx + dz * dz > (banKinh + O * 1.5f) * (banKinh + O * 1.5f)) bo.Add(kv.Key);
            }
            foreach (var k in bo) { if (o[k]) { var mf = o[k].GetComponent<MeshFilter>(); if (mf) Destroy(mf.sharedMesh); Destroy(o[k]); } o.Remove(k); }
        }

        /// <summary>Dựng ngay mọi ô quanh điểm p (dùng trước khi chụp ảnh / quay phim).</summary>
        public void DungHet(Vector3 p)
        {
            int r = Mathf.CeilToInt(banKinh / O) + 1;
            var tam = new Vector2Int(Mathf.FloorToInt(p.x / O), Mathf.FloorToInt(p.z / O));
            for (int x = -r; x <= r; x++)
                for (int z = -r; z <= r; z++)
                {
                    var k = new Vector2Int(tam.x + x, tam.y + z);
                    if (!o.ContainsKey(k)) o[k] = DungO(k);
                }
        }

        GameObject DungO(Vector2Int k)
        {
            var L = new Luoi();
            var rnd = new System.Random(k.x * 73856093 ^ k.y * 19349663);
            float R() => (float)rnd.NextDouble();
            int n = Mathf.CeilToInt(O / buoc);
            Color goc = Luoi.Mau("#2f5a2c"), giua = Luoi.Mau("#4f9a4a"), ngon = Luoi.Mau("#a9c45a");
            for (int i = 0; i < n; i++)
                for (int j = 0; j < n; j++)
                {
                    float x = (k.x + (i + R()) / n) * O, z = (k.y + (j + R()) / n) * O;   // Unity
                    float wx = x, wz = -z;                                               // web
                    if (!LaCo(wx, wz)) continue;
                    float y = NenCo != null ? NenCo(wx, wz) : Hang.Cao(wx, wz) - 0.02f;
                    float bien = Hang.Fbm(wx * 0.05f, wz * 0.05f);
                    float cao = Mathf.Lerp(0.2f, 0.46f, bien) * (0.7f + R() * 0.6f);
                    Color mGiua = Color.Lerp(giua, Luoi.Mau("#6aa84a"), Hang.Fbm(wx * 0.11f + 3, wz * 0.11f));
                    BuiCo(L, new Vector3(x, y, z), cao, R() * 6.28f, mGiua, goc, ngon, rnd);
                    if (R() < 0.03f) Hoa(L, new Vector3(x, y, z), cao * 1.1f, Luoi.Mau(HOA[rnd.Next(HOA.Length)]), rnd);
                }
            var go = new GameObject($"Co_{k.x}_{k.y}");
            go.transform.SetParent(transform, false);
            if (L.SoDinh == 0) return go;
            go.AddComponent<MeshFilter>().sharedMesh = L.Tao(go.name);
            var mr = go.AddComponent<MeshRenderer>();
            mr.sharedMaterial = vl;
            mr.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            return go;
        }

        static void BuiCo(Luoi L, Vector3 p, float cao, float g, Color giua, Color goc, Color ngon, System.Random rnd)
        {
            L.U2 = new Vector2(p.x, p.z);
            for (int b = 0; b < 3; b++)
            {
                float a = g + b * 2.0944f + (float)rnd.NextDouble() * 0.6f;
                Vector3 d = new(Mathf.Cos(a), 0, Mathf.Sin(a));          // hướng mặt lá
                Vector3 ngang = new(-d.z, 0, d.x);
                Vector3 nghieng = d * (0.08f + (float)rnd.NextDouble() * 0.16f) * cao;
                float w = 0.045f * (0.8f + (float)rnd.NextDouble() * 0.4f);
                float h = cao * (0.75f + (float)rnd.NextDouble() * 0.5f);
                Vector3 o0 = p + ngang * ((float)rnd.NextDouble() - 0.5f) * 0.12f;
                L.U1 = new Vector2(0, h);
                Vector3 A(float t, float s) => o0 + ngang * (w * s * (1 - t * 0.7f)) + Vector3.up * (h * t) + nghieng * t * t;
                Color M(float t) { var c = t < 0.5f ? Color.Lerp(goc, giua, t * 2) : Color.Lerp(giua, ngon, (t - 0.5f) * 2); c.a = t; return c; }
                // đốt 1, đốt 2, ngọn
                L.Tu(A(0, -1), A(0, 1), A(0.5f, 1), A(0.5f, -1), Color.white, 1, d);
                SuaMau(L, M(0), M(0), M(0.5f), M(0.5f));
                L.Tu(A(0.5f, -1), A(0.5f, 1), A(0.85f, 1), A(0.85f, -1), Color.white, 1, d);
                SuaMau(L, M(0.5f), M(0.5f), M(0.85f), M(0.85f));
                int i0 = L.SoDinh;
                L.TamGiac(A(0.85f, -1), A(1, 0), A(0.85f, 1), Color.white, 1);
                var cn = M(0.85f); L.C[i0] = cn; L.C[i0 + 1] = M(1); L.C[i0 + 2] = cn;
                L.N[i0] = L.N[i0 + 1] = L.N[i0 + 2] = d;
            }
            L.U1 = Vector2.zero;
        }

        static void SuaMau(Luoi L, Color a, Color b, Color c, Color d)
        {
            int i = L.SoDinh - 4; L.C[i] = a; L.C[i + 1] = b; L.C[i + 2] = c; L.C[i + 3] = d;
        }

        static void Hoa(Luoi L, Vector3 p, float cao, Color mau, System.Random rnd)
        {
            L.U2 = new Vector2(p.x, p.z);
            L.U1 = new Vector2(0, cao);
            Vector3 t = p + Vector3.up * cao;
            float r = 0.04f + (float)rnd.NextDouble() * 0.03f;
            mau.a = 1;
            for (int k = 0; k < 2; k++)
            {
                Vector3 u = (k == 0 ? Vector3.right : Vector3.forward) * r;
                L.Tu(t - u + Vector3.down * r * 0.3f, t + u + Vector3.down * r * 0.3f, t + u + Vector3.up * r * 0.6f, t - u + Vector3.up * r * 0.6f, mau, 1, Vector3.up);
            }
            L.Dia(t + Vector3.up * 0.01f, 0, r, 6, mau, 1);
            int n = L.SoDinh;
            for (int i = n - 14; i < n; i++) { var c = L.C[i]; c.a = 1; L.C[i] = c; }
            L.U1 = Vector2.zero;
        }
    }
}
