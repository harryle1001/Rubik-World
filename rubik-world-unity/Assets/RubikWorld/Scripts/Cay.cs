using System.Collections.Generic;
using UnityEngine;

namespace RubikWorld
{
    /// <summary>Cây dựng bằng thuật toán phân cành: thân (nón cụt) → cành đệ quy → cụm lá (3 tấm chéo, vân lá cắt alpha).
    /// Pháp tuyến lá hướng ra từ tâm tán (tán sáng tròn mềm, không lộ tấm phẳng), AO tối dần vào lòng tán,
    /// alpha màu đỉnh = trọng số lay (gốc 0 → ngọn 1). Mỗi cây chở gốc (uv2) → pha lay riêng.</summary>
    public static class Cay
    {
        public enum Kieu { BoDe, Phuong, Bang, Thong }

        struct ThongSo
        {
            public float than, rThan, tan, cumLa, xoe; public int tang, nhanh, soCum;
            public string la, laToi, vo; public float hoa; public string mauHoa;
        }

        static ThongSo Lay(Kieu k) => k switch
        {
            // bồ đề: thân 5,5 m to, rễ bạnh, tán xoè rộng 8 m (13/φ), lá tim đuôi nhọn — xanh tươi
            Kieu.BoDe => new ThongSo { than = 5.5f, rThan = 0.9f, tan = 13 / Phi.P, cumLa = 2.6f, xoe = 0.86f, tang = 4, nhanh = 5, soCum = 233, la = "#5aa64f", laToi = "#2f6b3a", vo = "#6e4a30" },
            // phượng: tán dù bẹt, hoa đỏ cam 38 %
            Kieu.Phuong => new ThongSo { than = 3.4f, rThan = 0.32f, tan = 5.5f, cumLa = 1.9f, xoe = 1.0f, tang = 3, nhanh = 4, soCum = 89, la = "#6fb04a", laToi = "#3a7a36", vo = "#7a5a44", hoa = 0.382f, mauHoa = "#e8452c" },
            // bàng / sấu: tán tròn cao
            Kieu.Bang => new ThongSo { than = 3.0f, rThan = 0.28f, tan = 3.6f, cumLa = 1.7f, xoe = 0.55f, tang = 3, nhanh = 3, soCum = 55, la = "#4f9a4a", laToi = "#2e6838", vo = "#6a5040" },
            _ => new ThongSo { than = 2.2f, rThan = 0.24f, tan = 2.8f, cumLa = 1.5f, xoe = 0.3f, tang = 3, nhanh = 3, soCum = 34, la = "#3d7d45", laToi = "#24502c", vo = "#5a4232" },
        };

        /// <summary>Dựng một cây vào L tại gốc `goc` (Unity), xoay `yaw`, tỉ lệ `tl`.</summary>
        public static void Dung(Luoi L, Kieu kieu, Vector3 goc, float yaw, float tl, int seed)
        {
            var ts = Lay(kieu);
            var rnd = new System.Random(seed);
            float R() => (float)rnd.NextDouble();
            var q = Quaternion.Euler(0, yaw, 0);
            Vector3 X(Vector3 p) => goc + q * (p * tl);
            L.U2 = new Vector2(goc.x, goc.z);
            Color vo = Luoi.Mau(ts.vo);
            float caoTan = ts.than + ts.tan * 0.62f;
            Color VoW(float y) { var c = vo * Mathf.Lerp(0.78f, 1.08f, Mathf.Clamp01(y / ts.than)); c.a = Mathf.Clamp01(y / (caoTan * 1.6f)); return c; }

            // ── thân
            L.U1 = new Vector2(0, 1);
            int canhThan = kieu == Kieu.BoDe ? 13 : 8;
            Vector3 dinhThan = new Vector3((R() - 0.5f) * 0.4f, ts.than, (R() - 0.5f) * 0.4f);
            int doan = 4;
            for (int i = 0; i < doan; i++)
            {
                float t0 = (float)i / doan, t1 = (float)(i + 1) / doan;
                Vector3 a = Vector3.Lerp(Vector3.zero, dinhThan, t0) - Vector3.up * (i == 0 ? 0.3f : 0);
                Vector3 b = Vector3.Lerp(Vector3.zero, dinhThan, t1);
                float r0 = ts.rThan * Mathf.Lerp(1.0f, 0.72f, t0), r1 = ts.rThan * Mathf.Lerp(1.0f, 0.72f, t1);
                OngMau(L, X(a), X(b), r0 * tl, r1 * tl, canhThan, VoW(a.y), VoW(b.y));
            }
            if (kieu == Kieu.BoDe)
            {   // rễ bạnh: 8 gờ toả ra (góc vàng), chìm dần xuống đất
                for (int i = 0; i < 8; i++)
                {
                    float a = i * 2.39996f + R() * 0.3f;
                    Vector3 d = new(Mathf.Cos(a), 0, Mathf.Sin(a));
                    Vector3 p0 = d * ts.rThan * 0.5f + Vector3.up * 1.6f, p1 = d * (ts.rThan + 1.4f + R() * 1.6f) + Vector3.down * 0.25f;
                    OngMau(L, X(p0), X(p1), 0.42f * tl, 0.12f * tl, 7, VoW(1), VoW(0));
                }
                // rễ phụ buông thõng từ cành (đặc trưng cây đa/bồ đề)
            }

            // ── cành đệ quy, ghi lại các đầu cành để gắn lá
            var dau = new List<(Vector3 p, float r)>();
            void Nhanh(Vector3 a, Vector3 dir, float dai, float r, int tang)
            {
                Vector3 b = a + dir * dai;
                b.y = Mathf.Min(b.y, caoTan + ts.tan * 0.3f);
                OngMau(L, X(a), X(b), r * tl, r * 0.62f * tl, tang >= ts.tang - 1 ? 7 : 5, VoW(a.y), VoW(b.y));
                if (tang <= 1) { dau.Add((b, r)); return; }
                int n = tang == ts.tang ? ts.nhanh : 2 + rnd.Next(2);
                for (int i = 0; i < n; i++)
                {
                    float g = (i + R() * 0.5f) * 2 * Mathf.PI / n;
                    Vector3 ngang = new(Mathf.Cos(g), 0, Mathf.Sin(g));
                    Vector3 d2 = (dir * (1 - ts.xoe) + ngang * ts.xoe + Vector3.up * (0.35f + R() * 0.3f)).normalized;
                    Nhanh(b, d2, dai * (0.62f + R() * 0.16f), r * 0.618f, tang - 1);
                }
                if (tang <= 2) dau.Add((b, r));
            }
            Nhanh(dinhThan, Vector3.up, ts.tan * 0.42f, ts.rThan * 0.72f, ts.tang);

            if (kieu == Kieu.BoDe)
                for (int i = 0; i < 13; i++)
                {   // rễ khí sinh buông từ cành ngang xuống gần đất
                    var (p, _) = dau[rnd.Next(dau.Count)];
                    if (p.y < ts.than + 1) continue;
                    Vector3 day = new(p.x * 0.8f, 0.4f + R() * 1.6f, p.z * 0.8f);
                    OngMau(L, X(p), X(day), 0.05f * tl, 0.03f * tl, 4, VoW(p.y), VoW(day.y));
                }

            // ── lá: các cụm rải theo đầu cành + lấp đầy hình tán (elipxoit dẹt)
            Vector3 tamTan = new(dinhThan.x, caoTan, dinhThan.z);
            Vector3 banTruc = new(ts.tan, ts.tan * (kieu == Kieu.Phuong ? 0.38f : kieu == Kieu.BoDe ? 0.55f : 0.8f), ts.tan);
            Color la = Luoi.Mau(ts.la), laToi = Luoi.Mau(ts.laToi);
            Color hoa = ts.mauHoa != null ? Luoi.Mau(ts.mauHoa) : la;
            for (int i = 0; i < ts.soCum; i++)
            {
                Vector3 p;
                if (i < dau.Count) p = dau[i].p + new Vector3(R() - 0.5f, R() * 0.6f, R() - 0.5f) * ts.cumLa * 0.5f;
                else
                {   // điểm ngẫu nhiên trong tán, dồn ra vỏ ngoài (lòng tán rỗng, đỡ phí tam giác)
                    Vector3 d = new Vector3(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1).normalized;
                    float rr = Mathf.Lerp(0.62f, 1.0f, Mathf.Sqrt(R()));
                    p = tamTan + Vector3.Scale(d, banTruc) * rr;
                    if (p.y < ts.than * 0.9f) p.y = ts.than * 0.9f + R();
                }
                Vector3 tuTam = Vector3.Scale(p - tamTan, new Vector3(1 / banTruc.x, 1 / banTruc.y, 1 / banTruc.z));
                float ngoai = Mathf.Clamp01(tuTam.magnitude);
                float ao = Mathf.Lerp(0.38f, 1.0f, Mathf.Clamp01(ngoai * 0.7f + Mathf.Clamp01(tuTam.y * 0.5f + 0.5f) * 0.4f));
                Color m = Color.Lerp(laToi, la, Mathf.Clamp01(ngoai * 0.8f + R() * 0.3f));
                if (ts.hoa > 0 && R() < ts.hoa && tuTam.y > -0.2f) m = Color.Lerp(hoa, hoa * 1.15f, R());
                Vector3 nTan = (q * (p - tamTan)).normalized + Vector3.up * 0.3f;
                CumLa(L, X(p), ts.cumLa * tl * (0.8f + R() * 0.4f), m, ao, nTan.normalized, Mathf.Clamp01(p.y / (caoTan * 1.3f)) * 0.9f + 0.1f, rnd);
            }
            L.U1 = Vector2.zero; L.U2 = Vector2.zero;
        }

        static void OngMau(Luoi L, Vector3 a, Vector3 b, float r0, float r1, int canh, Color ca, Color cb)
        {
            int dau = L.SoDinh;
            L.Ong(a, b, r0, r1, canh, ca, 1);
            for (int i = dau; i < L.SoDinh; i++) L.C[i] = (i - dau) % 2 == 0 ? ca : cb;   // đỉnh chẵn ở đáy, lẻ ở đỉnh ống
        }

        /// <summary>Cụm lá: 3 tấm vuông chéo nhau quanh tâm, xoay ngẫu nhiên; pháp tuyến = hướng tán (n).</summary>
        static void CumLa(Luoi L, Vector3 tam, float co, Color mau, float ao, Vector3 n, float lay, System.Random rnd)
        {
            L.U1 = new Vector2(1, ao);
            mau.a = lay;
            var q = Quaternion.Euler((float)rnd.NextDouble() * 60 - 30, (float)rnd.NextDouble() * 360, (float)rnd.NextDouble() * 60 - 30);
            Vector3[] truc = { Vector3.right, Vector3.forward, (Vector3.right + Vector3.forward).normalized };
            Vector3[] len = { Vector3.up, Vector3.up, Vector3.Cross(truc[2], Vector3.up) };
            for (int k = 0; k < 3; k++)
            {
                Vector3 u = q * truc[k] * co * 0.5f, v = q * (k == 2 ? Vector3.up : len[k]) * co * 0.5f;
                if (k == 2) v = q * Vector3.forward * co * 0.5f + q * Vector3.up * co * 0.15f;
                int i0 = L.SoDinh;
                L.Tu(tam - u - v, tam + u - v, tam + u + v, tam - u + v, mau, co, n);
                // UV cụm lá theo góc tấm (0..1), không theo mét
                L.UV[i0] = new Vector2(0, 0); L.UV[i0 + 1] = new Vector2(1, 0); L.UV[i0 + 2] = new Vector2(1, 1); L.UV[i0 + 3] = new Vector2(0, 1);
            }
            L.U1 = new Vector2(0, 1);
        }
    }
}
