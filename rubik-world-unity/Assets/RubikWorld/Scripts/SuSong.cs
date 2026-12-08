using System.Collections.Generic;
using UnityEngine;
using static RubikWorld.Hang;

namespace RubikWorld
{
    /// <summary>Sự sống quanh bùng binh và trường: người đi dạo quanh tượng, học sinh đi giữa bùng binh và cổng,
    /// trẻ con chạy đuổi quanh cột cờ, người đi vỉa hè đường vòng; xe đạp chạy ngược chiều kim đồng hồ quanh làn bùng binh
    /// và đường vòng; đàn bồ câu/én bay vòng; tượng Rubik quay chậm, tầng trên xoay 90° mỗi 6,85 s.
    /// Mọi chuyển động là hàm của thời gian → cùng một giây ở mọi máy cho ra cùng một cảnh (chụp/quay lặp lại được).</summary>
    public class SuSong : MonoBehaviour
    {
        public DungCanh canh;
        public float t0;                       // đồng hồ riêng (DieuPhoi có thể tua để chụp)
        readonly List<(Transform tf, System.Func<float, (Vector3 p, Vector3 dir)> duong)> nguoi = new();
        readonly List<XeDap> xe = new();
        Mesh chim; Material vlChim;
        readonly List<Matrix4x4> mtChim = new();
        RenderParams rpChim;

        class XeDap
        {
            public Transform tf, b0, b1; public NhanVat nguoi;
            public Vector3 tam; public float r, v, pha, y; public bool vongTo;
        }

        public void Dung()
        {
            var goc = new GameObject("SuSong").transform; goc.SetParent(transform, false);
            int seed = 100;
            Vector3 c = W(PLAZA_C, TOWN_Y);
            // 1) đi dạo quanh tượng (r 9,8)
            for (int i = 0; i < 6; i++)
            {
                float a0 = i * 1.0472f + 0.3f, v = (i % 2 == 0 ? 1 : -1) * (0.9f + i * 0.06f), r = 9.8f + (i % 3) * 0.3f;
                Them(goc, seed++, i % 3 == 0, t => { float a = a0 + v * t / r; return (c + new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a)) * r, new Vector3(-Mathf.Sin(a), 0, Mathf.Cos(a)) * Mathf.Sign(v)); });
            }
            // 2) học sinh đi qua lại giữa mép bùng binh và cửa chính trường (đi trên lối lát giữa)
            for (int i = 0; i < 7; i++)
            {
                float xa = PLAZA_C.x + PLAZA_RO + 0.8f, xb = -27f, z = CONG.y + (i - 3) * 0.75f, v = 1.05f + (i % 3) * 0.12f, lech = i * 7.3f;
                Them(goc, seed++, true, t =>
                {
                    float L = xb - xa, s = Mathf.PingPong(t * v + lech, L);
                    bool di = Mathf.Repeat(t * v + lech, 2 * L) < L;
                    float x = xa + s;
                    return (W(x, DungCanh.NenY(x, z), z), di ? Vector3.right : Vector3.left);
                });
            }
            // 3) trẻ con chạy đuổi nhau quanh cột cờ sân trong
            Vector3 co = W(-40, FLAT + 0.05f, 9);
            for (int i = 0; i < 5; i++)
            {
                float a0 = i * 1.2566f, r = 5.5f + (i % 2) * 0.6f, v = 2.6f + i * 0.13f; int ii = i;
                Them(goc, seed++, true, t => { float a = a0 + v * t / r + Mathf.Sin(t * 0.8f + ii) * 0.3f; return (co + new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a)) * r, new Vector3(-Mathf.Sin(a), 0, Mathf.Cos(a))); });
            }
            // 4) vỉa hè đường vòng (2 phía), tránh đoạn trong bùng binh
            for (int i = 0; i < 10; i++)
            {
                float r = RING_ROAD_R + (i % 2 == 0 ? 1 : -1) * (ROAD_W / 2 + 0.81f), a0 = i * 0.71f + 0.4f, v = (i % 4 < 2 ? 1 : -1) * (1.1f + i * 0.04f);
                Them(goc, seed++, i % 3 != 0, t =>
                {
                    float a = a0 + v * t / r;
                    Vector2 p = Polar(r, a);
                    Vector3 u = W(p, DungCanh.NenY(p.x, p.y));
                    Vector2 d = new Vector2(-Mathf.Sin(a), Mathf.Cos(a)) * Mathf.Sign(v);
                    return (u, new Vector3(d.x, 0, -d.y));
                });
            }
            // xe đạp: 3 chiếc quanh làn bùng binh, 4 chiếc trên đường vòng (làn phải, ngược chiều kim đồng hồ)
            for (int i = 0; i < 3; i++) xe.Add(TaoXe(goc, seed++, c + Vector3.down * (TOWN_Y - FLAT - 0.07f), (PLAZA_LANE.x + PLAZA_LANE.y) / 2, 3.4f + i * 0.3f, i * 2.094f, false));
            for (int i = 0; i < 4; i++) xe.Add(TaoXe(goc, seed++, new Vector3(0, FLAT + 0.03f, 0), RING_ROAD_R + 1.25f, 4.2f + i * 0.4f, i * 1.5708f + 0.5f, true));

            // chim
            vlChim = VL.Lay("Chim");
            chim = MeshChim();
            rpChim = new RenderParams(vlChim) { shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off, receiveShadows = false, worldBounds = new Bounds(Vector3.zero, Vector3.one * 2000) };
        }

        void Them(Transform goc, int seed, bool tre, System.Func<float, (Vector3, Vector3)> duong)
        {
            var nv = NhanVat.Tao(goc, "Nguoi_" + seed, seed, tre);
            nguoi.Add((nv.transform, duong));
        }

        XeDap TaoXe(Transform goc, int seed, Vector3 tam, float r, float v, float pha, bool vongTo)
        {
            var rnd = new System.Random(seed);
            var tf = new GameObject("XeDap_" + seed).transform; tf.SetParent(goc, false);
            string[] son = { "#c8362e", "#2f63c0", "#2f9a4a", "#f2c230", "#3f8a73", "#ef7a22" };
            Color khung = Luoi.Mau(son[rnd.Next(son.Length)]), den = Luoi.Mau("#1f1f22"), bac = Luoi.Mau("#c9ccd2");
            var L = new Luoi();
            L.O(0, 3);
            Vector3 sau = new(0, 0.34f, -0.52f), truoc = new(0, 0.34f, 0.52f), yen = new(0, 0.86f, -0.24f), ghiDong = new(0, 0.98f, 0.42f), bdap = new(0, 0.32f, -0.02f);
            L.Ong(sau, bdap, 0.022f, 0.022f, 6, khung); L.Ong(bdap, yen, 0.024f, 0.024f, 6, khung);
            L.Ong(yen, ghiDong + Vector3.down * 0.12f, 0.024f, 0.024f, 6, khung); L.Ong(bdap, ghiDong + Vector3.down * 0.12f, 0.026f, 0.026f, 6, khung);
            L.Ong(sau, yen, 0.016f, 0.016f, 6, khung); L.Ong(truoc, ghiDong, 0.02f, 0.02f, 6, bac);
            L.Ong(ghiDong + Vector3.left * 0.26f, ghiDong + Vector3.right * 0.26f, 0.016f, 0.016f, 6, den);
            L.O(0); L.Hop(yen + Vector3.up * 0.03f, new Vector3(0.12f, 0.05f, 0.24f), Quaternion.identity, den, 1, false);
            L.Hop(truoc + new Vector3(0, 0.42f, 0.12f), new Vector3(0.3f, 0.18f, 0.24f), Quaternion.identity, Luoi.Mau("#a8744a"), 1, false);   // giỏ xe
            L.Vat(tf, "Khung", VL.Lay("Khoi"), true, true);
            Transform Banh(Vector3 p, string ten)
            {
                var W2 = new Luoi(); W2.O(0);
                var q = Quaternion.Euler(0, 0, 90);
                W2.Tru(new Vector3(0.02f, 0, 0), 0.34f, 0.34f, 0.04f, 21, den, 1, false, null, q);
                W2.Tru(new Vector3(0.025f, 0, 0), 0.3f, 0.3f, 0.05f, 21, bac, 1, false, null, q);
                for (int k = 0; k < 3; k++) W2.Hop(Vector3.zero, new Vector3(0.012f, 0.6f, 0.012f), Quaternion.Euler(k * 60, 0, 0), bac, 1, false);
                var g = W2.Vat(tf, ten, VL.Lay("Khoi"), true, true).transform;
                g.localPosition = p;
                return g;
            }
            var x = new XeDap { tf = tf, b0 = Banh(sau, "BanhSau"), b1 = Banh(truoc, "BanhTruoc"), tam = tam, r = r, v = v, pha = pha, vongTo = vongTo };
            x.nguoi = NhanVat.Tao(tf, "NguoiDap", seed + 7, rnd.NextDouble() < 0.6);
            x.nguoi.dapXe = true;
            float s = 1.45f / 1.7f;
            x.nguoi.transform.localPosition = new Vector3(0, 0.9f - 0.8f * s, -0.2f);
            return x;
        }

        static Mesh MeshChim()
        {
            var L = new Luoi();
            Color than = Luoi.Mau("#e8e4dc", 0), canh = Luoi.Mau("#d0ccc4", 0);
            L.Cau(Vector3.zero, new Vector3(0.07f, 0.06f, 0.16f), 8, 5, than);
            for (int s = -1; s <= 1; s += 2)
            {
                int i0 = L.SoDinh;
                Vector3 a = new(s * 0.04f, 0, 0.05f), b = new(s * 0.42f, 0, 0.0f), c = new(s * 0.38f, 0, -0.1f), d = new(s * 0.04f, 0, -0.07f);
                L.Tu(a, b, c, d, canh, 1, Vector3.up);
                for (int k = i0; k < L.SoDinh; k++) { var m = L.C[k]; m.a = Mathf.Abs(L.V[k].x) / 0.42f; L.C[k] = m; }
            }
            L.Tu(new Vector3(-0.05f, 0, -0.12f), new Vector3(0.05f, 0, -0.12f), new Vector3(0.08f, 0, -0.26f), new Vector3(-0.08f, 0, -0.26f), canh, 1, Vector3.up);
            return L.Tao("Chim");
        }

        void Update()
        {
            float t = t0 + Time.time;
            foreach (var (tf, duong) in nguoi)
            {
                var (p, d) = duong(t);
                tf.position = p;
                if (d.sqrMagnitude > 1e-4f) tf.rotation = Quaternion.LookRotation(d);
            }
            foreach (var x in xe)
            {
                float a = x.pha + x.v * t / x.r;
                Vector3 p = new(Mathf.Cos(a) * x.r, 0, Mathf.Sin(a) * x.r);
                Vector3 dir = new(-Mathf.Sin(a), 0, Mathf.Cos(a));
                p += x.tam;
                if (x.vongTo) p.y = DungCanh.NenY(p.x, -p.z) + 0.0f;
                x.tf.position = p;
                x.tf.rotation = Quaternion.LookRotation(dir) * Quaternion.Euler(0, 0, -7);    // nghiêng vào cua
                float quay = x.v * t / 0.34f * Mathf.Rad2Deg;
                x.b0.localRotation = x.b1.localRotation = Quaternion.Euler(quay, 0, 0);
                x.nguoi.DatPhaDap(x.v * t / 0.34f * 0.5f);
            }
            if (canh != null && canh.KhoiRubik != null)
            {
                canh.KhoiRubik.rotation = Quaternion.Euler(0, t * 5.4f, 0);
                float chu = 6.85f, k = Mathf.Floor(t / chu), f = Mathf.Clamp01((t - k * chu) / 1.618f);
                f = f * f * (3 - 2 * f);
                canh.TangTren.localRotation = Quaternion.Euler(0, (k + f) * 90, 0);
            }
            // chim: 2 đàn — bồ câu lượn vòng trên bùng binh, én bay nhanh trên sân trường
            mtChim.Clear();
            Vector3 c = W(PLAZA_C, 0);
            for (int i = 0; i < 21; i++)
            {
                float r = 21 + (i % 7) * 4.236f, cao = 13 + (i % 5) * 3.4f + Mathf.Sin(t * 0.7f + i) * 1.6f, w = 0.42f + (i % 3) * 0.06f;
                float a = t * w * 0.618f + i * 0.299f;
                Vector3 p = c + new Vector3(Mathf.Cos(a) * r, cao, Mathf.Sin(a) * r);
                Vector3 d = new(-Mathf.Sin(a), Mathf.Cos(t * 0.9f + i) * 0.12f, Mathf.Cos(a));
                mtChim.Add(Matrix4x4.TRS(p, Quaternion.LookRotation(d) * Quaternion.Euler(0, 0, -21), Vector3.one * 1.3f));
            }
            Vector3 s = W(-34, 0, 9);
            for (int i = 0; i < 13; i++)
            {
                float a = -t * 0.9f + i * 0.483f, r = 13 + Mathf.Sin(t * 0.37f + i * 1.7f) * 8;
                Vector3 p = s + new Vector3(Mathf.Cos(a) * r, 21 + Mathf.Sin(t * 1.3f + i) * 3.4f, Mathf.Sin(a) * r * 1.618f);
                Vector3 d = new(Mathf.Sin(a), 0, -Mathf.Cos(a) * 1.618f);
                mtChim.Add(Matrix4x4.TRS(p, Quaternion.LookRotation(d), Vector3.one * 0.9f));
            }
            if (chim != null && vlChim != null) Graphics.RenderMeshInstanced(rpChim, chim, 0, mtChim);
        }
    }
}
