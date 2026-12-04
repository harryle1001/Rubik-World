using System.Collections.Generic;
using UnityEngine;

namespace RubikWorld
{
    /// <summary>Vật liệu dùng chung (tạo sẵn trong Assets/Resources/VatLieu bởi Editor/XayDung.cs).</summary>
    public static class VL
    {
        static readonly Dictionary<string, Material> bo = new();
        public static Material Lay(string ten)
        {
            if (!bo.TryGetValue(ten, out var m) || m == null) { m = Resources.Load<Material>("VatLieu/" + ten); bo[ten] = m; }
            if (m == null) Debug.LogError("[RW] thiếu vật liệu " + ten);
            return m;
        }
    }

    /// <summary>Người (học sinh, thầy cô, người dân): một mesh màu đỉnh, chân tay cử động trong shader Song (_Kieu 2).
    /// Hướng mặt +z, chân ở y = 0. Mỗi khung hình đặt _Pha (theo quãng đường), _Di (đang đi), _Dap (ngồi đạp xe).</summary>
    public class NhanVat : MonoBehaviour
    {
        public static bool DoBong = true;  // điện thoại: người không đổ bóng (đỡ ~60 draw call bóng)
        public float buoc = 0.62f;        // sải chân (m) — tự nhân theo chiều cao
        public bool dapXe;
        MeshRenderer r;
        MaterialPropertyBlock mpb;
        Vector3 truoc;
        float pha, di, tocDo;
        static readonly int idPha = Shader.PropertyToID("_Pha"), idDi = Shader.PropertyToID("_Di"), idDap = Shader.PropertyToID("_Dap");

        static readonly string[] DA = { "#f2d3b5", "#e8c09c", "#d9a77f", "#c68c62", "#f5dcc4" };
        static readonly string[] TOC = { "#1d1714", "#2b201a", "#3d2b22", "#151213", "#4a3326" };
        static readonly string[] AO = { "#f7f4ee", "#f7f4ee", "#f7f4ee", "#8fb9cc", "#efe3c8", "#e8a33c", "#3f8a73", "#c45a3a" };
        static readonly string[] QUAN = { "#24345e", "#2b3b6b", "#1f2a44", "#5a4a3a", "#6e4a30" };

        /// <summary>Tạo người. tre = học sinh (thấp, khăn quàng đỏ, cặp sách). seed cố định → cùng diện mạo trên mọi máy.</summary>
        public static NhanVat Tao(Transform cha, string ten, int seed, bool tre, Color? mauAo = null)
        {
            var rnd = new System.Random(seed);
            string Chon(string[] a) => a[rnd.Next(a.Length)];
            float cao = tre ? 1.30f + (float)rnd.NextDouble() * 0.21f : 1.58f + (float)rnd.NextDouble() * 0.21f;
            float s = cao / 1.7f;
            bool vay = rnd.NextDouble() < 0.5;
            Color da = Luoi.Mau(Chon(DA)), toc = Luoi.Mau(Chon(TOC)), ao = mauAo ?? Luoi.Mau(tre ? (rnd.NextDouble() < 0.8 ? "#f7f4ee" : "#8fb9cc") : Chon(AO));
            Color quan = Luoi.Mau(Chon(QUAN)), giay = Luoi.Mau(rnd.NextDouble() < 0.5 ? "#f2f2f2" : "#2a2a2e"), khan = Luoi.Mau("#d8342c");

            var L = new Luoi();
            void P(int bo, float khop) => L.U1 = new Vector2(bo, khop * s);
            Vector3 S(float x, float y, float z) => new(x * s, y * s, z * s);
            // chân + giày (bộ phận 1 trái, 2 phải; khớp hông 0,8)
            for (int b = 1; b <= 2; b++)
            {
                float x = b == 1 ? -0.09f : 0.09f;
                P(b, 0.8f);
                L.Hop(S(x, 0.43f, 0), S(0.13f, 0.74f, 0.15f), Quaternion.identity, vay ? da : quan, 1, false);
                L.Hop(S(x, 0.045f, 0.03f), S(0.14f, 0.09f, 0.25f), Quaternion.identity, giay, 1, false);
                if (!vay) L.Hop(S(x, 0.62f, 0), S(0.145f, 0.36f, 0.165f), Quaternion.identity, quan, 1, false);
            }
            P(0, 0);
            // quần/váy + thân áo + khăn quàng
            if (vay) L.Tru(S(0, 0.6f, 0), 0.24f * s, 0.17f * s, 0.34f * s, 10, quan, 1, true);
            else L.Hop(S(0, 0.86f, 0), S(0.34f, 0.18f, 0.2f), Quaternion.identity, quan, 1, false);
            L.Hop(S(0, 1.15f, 0), S(0.36f, 0.48f, 0.21f), Quaternion.identity, ao, 1, false);
            L.Hop(S(0, 1.39f, 0), S(0.3f, 0.06f, 0.18f), Quaternion.identity, ao, 1, false);
            if (tre)
            {
                L.TamGiac(S(-0.09f, 1.38f, 0.107f), S(0.09f, 1.38f, 0.107f), S(0, 1.2f, 0.108f), khan, 1);
                L.Hop(S(0, 1.12f, -0.17f), S(0.3f, 0.36f, 0.13f), Quaternion.identity, Luoi.Mau(rnd.NextDouble() < 0.5 ? "#c45a3a" : "#3f6fb0"), 1, false);  // cặp sách
            }
            // tay (3 trái, 4 phải; khớp vai 1,36)
            for (int b = 3; b <= 4; b++)
            {
                float x = b == 3 ? -0.235f : 0.235f;
                P(b, 1.36f);
                L.Hop(S(x, 1.21f, 0), S(0.1f, 0.32f, 0.11f), Quaternion.identity, ao, 1, false);
                L.Hop(S(x, 0.95f, 0), S(0.085f, 0.26f, 0.09f), Quaternion.identity, da, 1, false);
                L.Hop(S(x, 0.79f, 0.01f), S(0.09f, 0.08f, 0.1f), Quaternion.identity, da, 1, false);
            }
            P(0, 0);
            // cổ, đầu, tóc, mắt
            L.Tru(S(0, 1.41f, 0), 0.055f * s, 0.05f * s, 0.08f * s, 8, da, 1, false);
            L.Cau(S(0, 1.56f, 0.005f), S(0.115f, 0.13f, 0.12f), 12, 8, da);
            L.Cau(S(0, 1.585f, -0.012f), S(0.128f, 0.128f, 0.132f), 12, 8, toc, 0, vay ? 0.62f : 0.47f);
            if (vay) L.Cau(S(0, 1.47f, -0.11f), S(0.07f, 0.12f, 0.05f), 8, 6, toc);      // tóc buộc sau gáy
            Color mat = Luoi.Mau("#231c1a");
            L.Hop(S(-0.042f, 1.565f, 0.117f), S(0.022f, 0.03f, 0.01f), Quaternion.identity, mat, 1, false);
            L.Hop(S(0.042f, 1.565f, 0.117f), S(0.022f, 0.03f, 0.01f), Quaternion.identity, mat, 1, false);

            var go = L.Vat(cha, ten, VL.Lay("Nguoi"), DoBong, true);
            var nv = go.AddComponent<NhanVat>();
            nv.buoc = 0.62f * s;
            return nv;
        }

        void Awake() { r = GetComponent<MeshRenderer>(); mpb = new MaterialPropertyBlock(); truoc = transform.position; }

        void LateUpdate()
        {
            float dt = Mathf.Max(Time.deltaTime, 1e-4f);
            Vector3 p = transform.position;
            Vector3 d = p - truoc; d.y = 0;
            float v = d.magnitude / dt;
            if (v > 20) v = 0;                                     // dịch chuyển tức thời (dựng lại, đổi chỗ) → không tính
            tocDo = Mathf.Lerp(tocDo, v, 1 - Mathf.Exp(-dt * 10));
            truoc = p;
            di = Mathf.Clamp01(tocDo / 0.9f);
            if (!dapXe) pha += tocDo * dt / buoc * Mathf.PI * 0.5f;
            if (dapXe) { di = 0; }
            mpb.SetFloat(idPha, pha);
            mpb.SetFloat(idDi, di);
            mpb.SetFloat(idDap, dapXe ? 1 : 0);
            r.SetPropertyBlock(mpb);
        }

        /// <summary>Đạp xe: pha chân theo vòng bánh (gọi từ XeDap).</summary>
        public void DatPhaDap(float p) { pha = p; }
    }
}
