using System.Collections.Generic;
using UnityEngine;
using static RubikWorld.Hang;

namespace RubikWorld
{
    /// <summary>Dựng khu trung tâm Đảo Rubik lúc chạy (theo đúng toạ độ layout.js): địa hình, biển, đường vòng + 8 đường
    /// hướng tâm, bùng binh Rubik (tượng 3×3 xoay tầng), cổng + Trường Rubik, 13 nhà ở, cây bồ đề, cây phượng/bàng, đèn.
    /// Kiến trúc gộp theo cụm vào vật liệu Khoi (1 draw call/cụm).</summary>
    public class DungCanh : MonoBehaviour
    {
        public readonly List<Light> Den = new();
        public Transform TangTren, KhoiRubik;      // tượng Rubik: tầng trên xoay, cả khối quay chậm
        Material khoi;
        Transform goc;

        // ── bảng màu (chi-dao-nghe-thuat.md)
        static Color M(string h) => Luoi.Mau(h);
        static readonly Color KEM = M("#efe3c8"), KEM_S = M("#f7efdc"), DA_AM = M("#d6ccbb"), DA_AM_D = M("#a89c8a"), DA_XAM = M("#8f8373");
        static readonly Color NGOI = M("#c45a3a"), NGOI_D = M("#93402a"), CHOP = M("#3f8a73"), KINH = M("#8fb9cc"), DONG = M("#d4a24a");
        static readonly Color GO_D = M("#6e4a30"), GO = M("#a8744a"), NHUA = M("#55565c"), LAN = M("#a8664c"), SAT = M("#2b3a34"), TRANG = M("#f4f2ec");
        static readonly Color DEN = M("#ffd98a");

        public static float NenY(float x, float z)       // web x, z → mặt đi được (lát đá / đường / đất)
        {
            float dp = Vector2.Distance(new Vector2(x, z), PLAZA_C);
            if (dp < PLAZA_RP) return TOWN_Y;
            if (dp < PLAZA_RO) return dp < PLAZA_LANE.y && dp > PLAZA_LANE.x ? FLAT + 0.07f : TOWN_Y;
            if (x > PLAZA_C.x && x < CONG.x && Mathf.Abs(z - CONG.y) < 10 / Phi.P) return TOWN_Y;
            float rd = RoadDist(x, z);
            if (rd < ROAD_W / 2) return FLAT + 0.03f;
            if (rd < ROAD_W / 2 + 1.618f) return TOWN_Y;
            return Cao(x, z);
        }

        public void Dung()
        {
            khoi = VL.Lay("Khoi");
            goc = new GameObject("CanhTinh").transform;
            goc.SetParent(transform, false);
            Nen();
            Bien();
            Duong();
            BungBinh();
            Truong();
            NhaO();
            CayCoi();
            DenDuong();
        }

        // ════════════════ ĐỊA HÌNH + BIỂN ════════════════
        void Nen()
        {
            const float BUOC = 2.618f, MIN = -345, MAX = 345;
            int n = Mathf.CeilToInt((MAX - MIN) / BUOC);
            int oCo = 8;   // 8×8 khối cho cắt khung nhìn
            var vl = VL.Lay("Dao");
            for (int ox = 0; ox < oCo; ox++)
                for (int oz = 0; oz < oCo; oz++)
                {
                    int i0 = ox * n / oCo, i1 = (ox + 1) * n / oCo, j0 = oz * n / oCo, j1 = (oz + 1) * n / oCo;
                    var L = new Luoi();
                    int w = i1 - i0 + 1;
                    for (int j = j0; j <= j1; j++)
                        for (int i = i0; i <= i1; i++)
                        {
                            float x = MIN + i * BUOC, z = MIN + j * BUOC;
                            float h = Cao(x, -z);
                            float hx = Cao(x + 0.5f, -z) - Cao(x - 0.5f, -z), hz = Cao(x, -(z + 0.5f)) - Cao(x, -(z - 0.5f));
                            L.V.Add(new Vector3(x, h, z)); L.N.Add(new Vector3(-hx, 1, -hz).normalized);
                            L.C.Add(Color.white); L.UV.Add(new Vector2(x, z)); L.UV1.Add(Vector2.zero); L.UV2.Add(Vector2.zero);
                        }
                    for (int j = 0; j < j1 - j0; j++)
                        for (int i = 0; i < i1 - i0; i++)
                        {
                            int a = j * w + i, b = a + 1, c = a + w, d = c + 1;
                            L.T.Add(a); L.T.Add(c); L.T.Add(d); L.T.Add(a); L.T.Add(d); L.T.Add(b);
                        }
                    L.Vat(goc, $"Dat_{ox}_{oz}", vl, true, true);
                }
        }

        void Bien()
        {
            var L = new Luoi();
            const int GOC = 256;
            var vong = new List<float>();
            for (float r = 0; r < 430; r += 3.4f) vong.Add(r);
            for (float r = 430; r < 4200; r *= 1.0618f) vong.Add(r);
            vong.Add(4200);
            foreach (float r in vong)
                for (int k = 0; k <= GOC; k++)
                {
                    float a = -k * 2 * Mathf.PI / GOC;
                    L.V.Add(new Vector3(Mathf.Cos(a) * r, 0, Mathf.Sin(a) * r)); L.N.Add(Vector3.up);
                    L.C.Add(Color.white); L.UV.Add(Vector2.zero); L.UV1.Add(Vector2.zero); L.UV2.Add(Vector2.zero);
                }
            for (int j = 0; j < vong.Count - 1; j++)
                for (int k = 0; k < GOC; k++)
                {
                    int a = j * (GOC + 1) + k, b = a + GOC + 1;
                    L.T.Add(a); L.T.Add(b); L.T.Add(b + 1); L.T.Add(a); L.T.Add(b + 1); L.T.Add(a + 1);
                }
            var go = L.Vat(goc, "Bien", VL.Lay("Nuoc"), false, true);
            go.GetComponent<MeshFilter>().sharedMesh.bounds = new Bounds(Vector3.zero, new Vector3(8400, 20, 8400));
        }

        // ════════════════ ĐƯỜNG ════════════════
        bool TrongBungBinh(Vector3 u, float m = 0) => Vector2.Distance(new Vector2(u.x, -u.z), PLAZA_C) < PLAZA_RO + m;

        void Duong()
        {
            var L = new Luoi();
            // đường vòng R 92: mặt nhựa + vỉa hè 2 bên (lát đá, cao hơn 0,15 m, có bó vỉa)
            const int SEG = 233;
            float rIn = RING_ROAD_R - ROAD_W / 2, rOut = RING_ROAD_R + ROAD_W / 2, he = 1.618f;
            for (int k = 0; k < SEG; k++)
            {
                float a0 = k * 2 * Mathf.PI / SEG, a1 = (k + 1) * 2 * Mathf.PI / SEG;
                Vector3 D(float r, float a, float y) => W(Polar(r, a), y);
                if (TrongBungBinh(D(RING_ROAD_R, (a0 + a1) / 2, 0), 0.3f)) continue;
                L.O(4); L.Tu(D(rOut, a0, FLAT + 0.03f), D(rOut, a1, FLAT + 0.03f), D(rIn, a1, FLAT + 0.03f), D(rIn, a0, FLAT + 0.03f), NHUA, 4.236f, Vector3.up);
                // vạch giữa đứt quãng (bước 2·φ²)
                if (k % 2 == 0) { L.O(0); L.Tu(D(RING_ROAD_R + 0.07f, a0, FLAT + 0.045f), D(RING_ROAD_R + 0.07f, a1, FLAT + 0.045f), D(RING_ROAD_R - 0.07f, a1, FLAT + 0.045f), D(RING_ROAD_R - 0.07f, a0, FLAT + 0.045f), TRANG * 0.9f, 1, Vector3.up); }
                foreach (var (r0, r1) in new[] { (rIn - he, rIn), (rOut, rOut + he) })
                {
                    L.O(3); L.Tu(D(r1, a0, TOWN_Y), D(r1, a1, TOWN_Y), D(r0, a1, TOWN_Y), D(r0, a0, TOWN_Y), DA_AM, 1.618f, Vector3.up);
                    // bó vỉa (mặt đứng phía lòng đường)
                    float rb = r0 == rIn - he ? r1 : r0;
                    bool trong = r0 == rIn - he;
                    L.O(7);
                    Vector3 nr = D(1, (a0 + a1) / 2, 0); nr.y = 0; nr = nr.normalized * (trong ? 1 : -1);   // bó vỉa nhìn ra lòng đường
                    L.Tu(D(rb, a1, FLAT), D(rb, a0, FLAT), D(rb, a0, TOWN_Y), D(rb, a1, TOWN_Y), DA_AM_D, 1, nr);
                }
            }
            // 8 đường hướng tâm
            for (int k = 0; k < ZONES_N; k++)
            {
                float a = ZoneAngle(k);
                Vector2 dir = new(Mathf.Cos(a), Mathf.Sin(a)), ngang = new(-dir.y, dir.x);
                float r0 = R0[k], r1 = RING - 20;
                for (float t = r0; t < r1; t += 4.236f)
                {
                    float t1 = Mathf.Min(t + 4.236f, r1);
                    if (Mathf.Abs((t + t1) / 2 - RING_ROAD_R) < ROAD_W / 2 + he) continue;     // giao với đường vòng
                    Vector2 c0 = dir * t, c1 = dir * t1;
                    float y0 = Mathf.Max(FLAT, Cao(c0.x, c0.y)) + 0.03f, y1 = Mathf.Max(FLAT, Cao(c1.x, c1.y)) + 0.03f;
                    if (TrongBungBinh(W((c0 + c1) / 2, 0), 0.3f)) continue;
                    Vector3 P(Vector2 c, float s, float y) => W(c + ngang * s, y);
                    L.O(4); L.Tu(P(c0, -ROAD_W / 2, y0), P(c1, -ROAD_W / 2, y1), P(c1, ROAD_W / 2, y1), P(c0, ROAD_W / 2, y0), NHUA, 4.236f, Vector3.up);
                    foreach (float s in new[] { -1f, 1f })
                    {
                        float s0 = s * ROAD_W / 2, s1 = s * (ROAD_W / 2 + he);
                        L.O(3);
                        if (s > 0) L.Tu(P(c0, s0, y0 + 0.15f), P(c1, s0, y1 + 0.15f), P(c1, s1, y1 + 0.15f), P(c0, s1, y0 + 0.15f), DA_AM, 1.618f, Vector3.up);
                        else L.Tu(P(c0, s1, y0 + 0.15f), P(c1, s1, y1 + 0.15f), P(c1, s0, y1 + 0.15f), P(c0, s0, y0 + 0.15f), DA_AM, 1.618f, Vector3.up);
                    }
                }
            }
            // sân đón trước cổng: từ mép bùng binh tới bậc cổng, rộng 2·10/φ
            float hw = 10 / Phi.P, xa = PLAZA_C.x + PLAZA_RO - 0.3f, xb = CONG.x - 3;
            L.O(3); L.Tu(W(xa, TOWN_Y, CONG.y + hw), W(xb, TOWN_Y, CONG.y + hw), W(xb, TOWN_Y, CONG.y - hw), W(xa, TOWN_Y, CONG.y - hw), KEM, 1.618f, Vector3.up);
            L.O(7);
            L.Hop(W(0.5f * (xa + xb), TOWN_Y - 0.075f, CONG.y + hw + 0.15f), new Vector3(xb - xa, 0.3f, 0.3f), DA_AM_D, 1);
            L.Hop(W(0.5f * (xa + xb), TOWN_Y - 0.075f, CONG.y - hw - 0.15f), new Vector3(xb - xa, 0.3f, 0.3f), DA_AM_D, 1);
            L.Vat(goc, "Duong", khoi, false, true);
        }

        // ════════════════ BÙNG BINH RUBIK ════════════════
        void BungBinh()
        {
            var L = new Luoi();
            Vector3 c = W(PLAZA_C, 0);
            // sân lát (vân đá xếp + 2 vành khảm đá sẫm), làn xe đạp đỏ đất, gờ ngoài, bó vỉa
            L.O(3); L.Dia(c + Vector3.up * TOWN_Y, 0, PLAZA_RP, 89, DA_AM, 1.618f);
            L.O(7);
            foreach (float r in new[] { 13 / Phi.P3 * Phi.P, 13 / Phi.P })
                L.Dia(c + Vector3.up * (TOWN_Y + 0.025f), r - 0.236f, r, 89, DA_XAM, 1);
            L.Tru(c + Vector3.up * FLAT, PLAZA_RP + 0.3f, PLAZA_RP + 0.3f, TOWN_Y - FLAT + 0.05f, 89, DA_AM_D, 1, false);
            L.Dia(c + Vector3.up * (TOWN_Y + 0.05f), PLAZA_RP, PLAZA_RP + 0.3f, 89, KEM_S, 1);
            L.O(4); L.Dia(c + Vector3.up * (FLAT + 0.07f), PLAZA_LANE.x, PLAZA_LANE.y, 89, LAN, 2.618f);
            L.O(0); L.Dia(c + Vector3.up * (FLAT + 0.085f), (PLAZA_LANE.x + PLAZA_LANE.y) / 2 - 0.05f, (PLAZA_LANE.x + PLAZA_LANE.y) / 2 + 0.05f, 89, TRANG * 0.85f, 1);
            L.O(7); L.Dia(c + Vector3.up * TOWN_Y, PLAZA_LANE.y, PLAZA_RO, 89, KEM, 1);
            L.Tru(c + Vector3.up * FLAT, PLAZA_RO, PLAZA_RO, TOWN_Y - FLAT, 89, DA_AM_D, 1, false);
            // bệ tượng 3 tầng + bồn hoa vòng
            float y = TOWN_Y;
            L.O(7); L.Tru(c + Vector3.up * y, 6.1f, 6.1f, 0.5f, 55, KEM_S, 1, true, DA_AM_D);       // tường bồn hoa
            L.O(1); L.Dia(c + Vector3.up * (y + 0.42f), 4.236f, 5.9f, 55, M("#5b4636"), 1);        // đất bồn
            L.O(7); L.Tru(c + Vector3.up * y, 4.236f, 4.236f, 0.382f, 55, DA_AM, 1.618f);
            y += 0.382f;
            L.Tru(c + Vector3.up * y, 3.4f, 3.4f, 0.618f, 55, KEM, 1.618f, true, KEM_S);
            y += 0.618f;
            L.O(0); L.Tru(c + Vector3.up * y, 3.4f, 3.25f, 0.12f, 55, DONG, 1);
            y += 0.12f;
            L.O(7); L.Hop(c + Vector3.up * (y + 0.809f), new Vector3(2.618f, 1.618f, 2.618f), KEM_S, 1);
            L.O(0); L.Hop(c + Vector3.up * (y + 1.618f + 0.06f), new Vector3(2.8f, 0.12f, 2.8f), DONG, 1);
            float dayKhoi = y + 1.618f + 0.12f;
            // 8 cột đèn (giữa các ghế) + 4 ghế đá hướng vào tượng
            for (int k = 0; k < 8; k++)
            {
                float a = k * Mathf.PI / 4 + Mathf.PI / 8;
                Vector3 p = c + new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a)) * 11.09f + Vector3.up * TOWN_Y;
                CotDen(L, p, 4.236f);
            }
            for (int k = 0; k < 4; k++)
            {
                float a = k * Mathf.PI / 2 + Mathf.PI / 4;
                Vector3 d = new(Mathf.Cos(a), 0, Mathf.Sin(a));
                GheDa(L, c + d * 8.09f + Vector3.up * TOWN_Y, d);
            }
            L.Vat(goc, "BungBinh", khoi, true, true);

            // ── tượng Rubik 3×3: khối 27 ô (ô 1,618 m), tầng trên tách riêng để xoay
            KhoiRubik = new GameObject("TuongRubik").transform;
            KhoiRubik.SetParent(transform, false);
            KhoiRubik.position = c + Vector3.up * (dayKhoi + 1.5f * Phi.P);
            var duoi = new Luoi(); var tren = new Luoi();
            for (int i = -1; i <= 1; i++)
                for (int j = -1; j <= 1; j++)
                    for (int k = -1; k <= 1; k++)
                        ORubik(j == 1 ? tren : duoi, new Vector3(i, j, k) * Phi.P, i, j, k);
            duoi.Vat(KhoiRubik, "Rubik_Duoi", khoi, true, true);
            TangTren = tren.Vat(KhoiRubik, "Rubik_Tren", khoi, true, true).transform;
        }

        static readonly Color[] RUBIK = { M("#c8362e"), M("#ef7a22"), M("#f4f2ec"), M("#f2c230"), M("#2f63c0"), M("#2f9a4a") };
        void ORubik(Luoi L, Vector3 tam, int i, int j, int k)
        {
            float s = Phi.P * 0.97f;
            L.O(7); L.Hop(tam, Vector3.one * s, Quaternion.identity, M("#1c1c20"), 1, false);
            L.O(0, 3);
            float m = s * 0.5f + 0.012f, w = s * 0.42f;
            void Mat(Vector3 n, Color mau)
            {
                Vector3 t = Mathf.Abs(n.y) > 0.5f ? Vector3.right : Vector3.Cross(n, Vector3.up).normalized;
                Vector3 u = Vector3.Cross(t, n) * -1;
                if (Mathf.Abs(n.y) > 0.5f) u = Vector3.forward * (n.y > 0 ? 1 : -1) * -1;
                Vector3 o = tam + n * m;
                L.Tu(o - t * w - u * w, o + t * w - u * w, o + t * w + u * w, o - t * w + u * w, mau, 1, n);
            }
            if (i == 1) Mat(Vector3.right, RUBIK[0]);
            if (i == -1) Mat(Vector3.left, RUBIK[1]);
            if (j == 1) Mat(Vector3.up, RUBIK[2]);
            if (j == -1) Mat(Vector3.down, RUBIK[3]);
            if (k == 1) Mat(Vector3.forward, RUBIK[4]);
            if (k == -1) Mat(Vector3.back, RUBIK[5]);
        }

        void CotDen(Luoi L, Vector3 p, float cao)
        {
            L.O(7); L.Tru(p, 0.21f, 0.16f, 0.38f, 8, SAT, 1);
            L.O(0); L.Tru(p, 0.075f, 0.06f, cao, 8, SAT, 1, false);
            L.Hop(p + Vector3.up * (cao + 0.05f), new Vector3(0.42f, 0.08f, 0.42f), SAT, 1);
            L.O(0, 2); L.Hop(p + Vector3.up * (cao + 0.3f), new Vector3(0.34f, 0.42f, 0.34f), DEN, 1);
            L.O(0); L.Tru(p + Vector3.up * (cao + 0.51f), 0.3f, 0.02f, 0.26f, 4, DONG * 0.8f, 1, false, null, Quaternion.Euler(0, 45, 0));
            var den = new GameObject("Den").AddComponent<Light>();
            den.transform.SetParent(transform, false);
            den.transform.position = p + Vector3.up * (cao + 0.3f);
            den.type = LightType.Point; den.range = 13; den.intensity = 0; den.color = new Color(1f, 0.78f, 0.5f);
            den.shadows = LightShadows.None;
            Den.Add(den);
        }

        void GheDa(Luoi L, Vector3 p, Vector3 huong)
        {
            var q = Quaternion.LookRotation(huong);
            L.O(7);
            L.Hop(p + q * new Vector3(-0.9f, 0.22f, 0), new Vector3(0.24f, 0.44f, 0.42f), q, DA_AM_D, 1);
            L.Hop(p + q * new Vector3(0.9f, 0.22f, 0), new Vector3(0.24f, 0.44f, 0.42f), q, DA_AM_D, 1);
            L.O(5); L.Hop(p + q * new Vector3(0, 0.48f, 0), new Vector3(2.236f, 0.09f, 0.5f), q, GO, 0.618f);
            L.Hop(p + q * new Vector3(0, 0.82f, 0.24f), new Vector3(2.236f, 0.3f, 0.06f), q * Quaternion.Euler(-12, 0, 0), GO, 0.618f);
        }

        // ════════════════ TRƯỜNG RUBIK ════════════════
        // Cửa sổ trên tường: c = tâm ô cửa trên mặt tường, n = pháp tuyến ra ngoài.
        void CuaSo(Luoi L, Vector3 c, Vector3 n, float w, float h, Color khung)
        {
            var q = Quaternion.LookRotation(n);
            Vector3 t = Vector3.Cross(n, Vector3.up);
            L.O(0, 1); L.Tu(c - t * w / 2 - Vector3.up * h / 2 + n * 0.03f, c + t * w / 2 - Vector3.up * h / 2 + n * 0.03f, c + t * w / 2 + Vector3.up * h / 2 + n * 0.03f, c - t * w / 2 + Vector3.up * h / 2 + n * 0.03f, KINH, 1, n);
            L.O(0);
            float k = 0.09f, d = 0.12f;
            L.Hop(c + Vector3.up * (h / 2 + k / 2) + n * d / 2, new Vector3(w + k * 2, k, d), q, khung, 1);
            L.Hop(c - Vector3.up * (h / 2 + k / 2) + n * d / 2, new Vector3(w + k * 2, k, d), q, khung, 1);
            L.Hop(c + t * (w / 2 + k / 2) + n * d / 2, new Vector3(k, h, d), q, khung, 1);
            L.Hop(c - t * (w / 2 + k / 2) + n * d / 2, new Vector3(k, h, d), q, khung, 1);
            L.Hop(c + n * 0.06f, new Vector3(0.05f, h, 0.06f), q, khung, 1);                                 // đố giữa
            L.Hop(c + Vector3.up * h * 0.118f + n * 0.06f, new Vector3(w, 0.05f, 0.06f), q, khung, 1);       // đố ngang (chia φ)
            L.O(7); L.Hop(c - Vector3.up * (h / 2 + 0.14f) + n * 0.12f, new Vector3(w + 0.36f, 0.1f, 0.24f), q, KEM_S, 1);   // bậu
            L.O(5);
            foreach (float s in new[] { -1f, 1f })   // cửa chớp mở 2 bên
                L.Hop(c + t * s * (w * 0.75f + k) + n * 0.07f, new Vector3(w * 0.5f, h, 0.05f), q, CHOP, 0.618f);
        }

        /// <summary>Khối nhà nhiều tầng: 4 mặt tường vữa, chân đế đá, gờ tầng, cửa sổ đều theo mô-đun 3,4 m.</summary>
        void KhoiNha(Luoi L, Vector3 tam, Vector3 truoc, float rong, float sau, float y0, int soTang, float caoTang, Color tuong, bool cuaSo = true, float boCuaGiua = 0)
        {
            Vector3 phai = Vector3.Cross(truoc, Vector3.up);
            float de = 0.618f, cao = de + soTang * caoTang;
            Vector3[] nn = { truoc, phai, -truoc, -phai };
            float[] nua = { sau / 2, rong / 2, sau / 2, rong / 2 }, ngang = { rong / 2, sau / 2, rong / 2, sau / 2 };
            for (int f = 0; f < 4; f++)
            {
                Vector3 n = nn[f], t = Vector3.Cross(n, Vector3.up), c = tam + n * nua[f];
                float hw = ngang[f];
                L.O(1); L.Tu(c - t * hw + Vector3.up * y0, c + t * hw + Vector3.up * y0, c + t * hw + Vector3.up * (y0 + cao), c - t * hw + Vector3.up * (y0 + cao), tuong, 2.618f);
                L.O(7);
                var q = Quaternion.LookRotation(n);
                L.Hop(c + n * 0.06f + Vector3.up * (y0 + de / 2), new Vector3(hw * 2 + 0.24f, de, 0.12f), q, DA_AM, 1.618f);    // chân đế
                for (int k = 1; k <= soTang; k++)
                    L.Hop(c + n * 0.08f + Vector3.up * (y0 + de + k * caoTang - 0.12f), new Vector3(hw * 2 + 0.32f, k == soTang ? 0.42f : 0.2f, 0.16f + (k == soTang ? 0.14f : 0)), q, KEM_S, 1);
                if (!cuaSo) continue;
                int so = Mathf.FloorToInt((hw * 2 - 1.2f) / 3.4f);
                for (int k = 0; k < soTang; k++)
                    for (int i = 0; i < so; i++)
                    {
                        float u = (i - (so - 1) / 2f) * 3.4f;
                        if (boCuaGiua > 0 && f == 0 && Mathf.Abs(u) < boCuaGiua) continue;
                        CuaSo(L, c + t * u + Vector3.up * (y0 + de + k * caoTang + caoTang * 0.5f), n, 1.236f, 2.0f, KEM_S);
                    }
            }
            // góc nhà: trụ góc nhô (đỡ cạnh sắc)
            L.O(7);
            for (int a = -1; a <= 1; a += 2)
                for (int b = -1; b <= 1; b += 2)
                    L.Hop(tam + phai * a * rong / 2 + truoc * b * sau / 2 + Vector3.up * (y0 + cao / 2), new Vector3(0.42f, cao, 0.42f), Quaternion.LookRotation(truoc), KEM_S, 1);
        }

        /// <summary>Mái 4 dốc (dốc 1/φ), nóc dọc trục dài; có máng, mặt dưới hiên, bờ nóc.</summary>
        void Mai(Luoi L, Vector3 tam, Vector3 truc, float nuaDai, float nuaRong, float y, Color mau, float hien = 0.618f)
        {
            if (nuaRong > nuaDai) { (nuaDai, nuaRong) = (nuaRong, nuaDai); truc = Vector3.Cross(truc, Vector3.up); }
            Vector3 b = Vector3.Cross(truc, Vector3.up);
            float A = nuaDai + hien, B = nuaRong + hien, cao = nuaRong / Phi.P;
            float yE = y - hien / Phi.P;
            Vector3 E(float sa, float sb) => tam + truc * sa * A + b * sb * B + Vector3.up * yE;
            Vector3 R1 = tam + truc * (nuaDai - nuaRong) + Vector3.up * (y + cao), R0 = tam - truc * (nuaDai - nuaRong) + Vector3.up * (y + cao);
            L.O(2);
            // mặt dốc phía +b và −b (hình thang), đầu hồi ±truc (tam giác). Thứ tự: trái-dưới, phải-dưới, phải-trên, trái-trên nhìn từ ngoài
            void Doc(Vector3 bl, Vector3 br, Vector3 tr, Vector3 tl, bool tamGiac)
            {
                if (tamGiac) L.TamGiac(bl, br, tr, mau, 0.9f);
                else L.Tu(bl, br, tr, tl, mau, 0.9f);
            }
            // nhìn từ +b: phải = cross(b, up)
            Vector3 phaiB = Vector3.Cross(b, Vector3.up);
            bool dung = Vector3.Dot(phaiB, truc) > 0;
            if (dung) { Doc(E(-1, 1), E(1, 1), R1, R0, false); Doc(E(1, -1), E(-1, -1), R0, R1, false); Doc(E(1, 1), E(1, -1), R1, R1, true); Doc(E(-1, -1), E(-1, 1), R0, R0, true); }
            else { Doc(E(1, 1), E(-1, 1), R0, R1, false); Doc(E(-1, -1), E(1, -1), R1, R0, false); Doc(E(1, -1), E(1, 1), R1, R1, true); Doc(E(-1, 1), E(-1, -1), R0, R0, true); }
            // mặt dưới hiên (nhìn từ dưới lên) + diềm mái
            L.O(5);
            Vector3 d0 = E(-1, -1), d1 = E(1, -1), d2 = E(1, 1), d3 = E(-1, 1);
            if (dung) L.Tu(d3, d2, d1, d0, GO_D, 1, Vector3.down); else L.Tu(d0, d1, d2, d3, GO_D, 1, Vector3.down);
            L.O(0);
            var qd = Quaternion.LookRotation(truc);
            L.Hop(tam + b * B + Vector3.up * (yE - 0.09f), new Vector3(0.14f, 0.22f, A * 2), qd, KEM_S, 1);
            L.Hop(tam - b * B + Vector3.up * (yE - 0.09f), new Vector3(0.14f, 0.22f, A * 2), qd, KEM_S, 1);
            L.Hop(tam + truc * A + Vector3.up * (yE - 0.09f), new Vector3(B * 2, 0.22f, 0.14f), qd, KEM_S, 1);
            L.Hop(tam - truc * A + Vector3.up * (yE - 0.09f), new Vector3(B * 2, 0.22f, 0.14f), qd, KEM_S, 1);
            // bờ nóc
            L.O(2);
            L.Hop((R0 + R1) / 2 + Vector3.up * 0.1f, new Vector3(0.3f, 0.24f, (R1 - R0).magnitude + 0.3f), qd, NGOI_D, 0.9f);
        }

        void Truong()
        {
            var L = new Luoi();
            float y0 = FLAT, ct = 3.4f;
            Vector3 tay = Vector3.left;      // mặt trước trường nhìn về phía tây (cổng)
            // ── toà chính: x −21..−8, z(web) −18,5..36,5 (55 m), 3 tầng
            Vector3 tc = W(-14.5f, 0, 9);
            KhoiNha(L, tc, tay, 55, 13, y0, 3, ct, KEM, true, 7.5f);
            Mai(L, tc, Vector3.forward, 27.5f, 6.5f, y0 + 0.618f + 3 * ct + 0.3f, NGOI);
            // ── nhà giữa nhô ra + tháp đồng hồ + khối Rubik vàng trên đỉnh
            Vector3 tg = W(-16, 0, 9);
            KhoiNha(L, tg, tay, 13, 16, y0, 4, ct, KEM_S, true, 3.4f);
            float yG = y0 + 0.618f + 4 * ct;
            Mai(L, tg, Vector3.right, 8, 6.5f, yG + 0.3f, NGOI);
            Vector3 thap = W(-16, 0, 9);
            float yT = yG + 0.42f;
            L.O(1); L.Hop(thap + Vector3.up * (yT + 3.4f), new Vector3(6.85f, 6.85f, 6.85f), KEM, 2.618f);
            L.O(7); L.Hop(thap + Vector3.up * (yT + 6.85f + 0.15f), new Vector3(7.3f, 0.3f, 7.3f), KEM_S, 1);
            foreach (var n in new[] { Vector3.left, Vector3.right, Vector3.forward, Vector3.back })
            {   // mặt đồng hồ: vành đồng + mặt kem + 2 kim
                Vector3 o = thap + Vector3.up * (yT + 4.236f) + n * 3.44f;
                var q = Quaternion.LookRotation(n) * Quaternion.Euler(90, 0, 0);
                L.O(0); L.Tru(o - n * 0.02f, 1.75f, 1.75f, 0.12f, 34, DONG, 1, true, M("#f8f1dc"), q);
                L.Hop(o + n * 0.13f + Vector3.up * 0.55f, new Vector3(0.1f, 1.1f, 0.06f), Quaternion.LookRotation(n), M("#2b2420"), 1);
                L.Hop(o + n * 0.15f + Vector3.Cross(n, Vector3.up) * 0.4f, new Vector3(0.08f, 0.8f, 0.06f), Quaternion.LookRotation(n) * Quaternion.Euler(0, 0, 90), M("#2b2420"), 1);
            }
            Mai(L, thap, Vector3.forward, 3.6f, 3.6f, yT + 7.1f, NGOI_D, 0.382f);
            // khối Rubik vàng đồng 1,618 m trên nóc tháp
            float yR = yT + 7.1f + 3.6f / Phi.P + 0.3f + 0.809f;
            L.O(0, 3); L.Hop(thap + Vector3.up * yR, Vector3.one * Phi.P, Quaternion.Euler(35.26f, 45, 0), DONG, 1, false);
            // cửa chính: 4 cột, bậc, ô cửa vòm gỗ
            float xF = -16 - 8;
            for (int i = 0; i < 4; i++)
            {
                float z = 9 + (i - 1.5f) * 2.618f;
                L.O(7); L.Tru(W(xF - 1.618f, y0 + 0.618f, z), 0.3f, 0.26f, ct * 2 - 0.2f, 12, KEM_S, 1);
            }
            L.O(7); L.Hop(W(xF - 1.618f, y0 + 0.618f + ct * 2 - 0.1f, 9), new Vector3(1.0f, 0.4f, 10.5f), KEM_S, 1);
            L.O(2); L.Hop(W(xF - 1.618f, y0 + 0.618f + ct * 2 + 0.25f, 9), new Vector3(1.3f, 0.3f, 10.9f), NGOI_D, 0.9f);
            for (int b = 0; b < 3; b++) { L.O(7); L.Hop(W(xF - 1.4f - b * 0.42f, y0 + 0.618f - 0.206f * (b + 1) + 0.103f, 9), new Vector3(0.42f + 2.8f - b * 0.6f, 0.206f, 10.5f + b * 0.6f), DA_AM, 1); }
            L.O(0, 1); L.Tu(W(xF - 0.02f, y0 + 0.618f, 9 + 1.6f), W(xF - 0.02f, y0 + 0.618f, 9 - 1.6f), W(xF - 0.02f, y0 + 0.618f + 3.2f, 9 - 1.6f), W(xF - 0.02f, y0 + 0.618f + 3.2f, 9 + 1.6f), KINH, 1, Vector3.left);
            L.O(5); L.Hop(W(xF - 0.06f, y0 + 0.618f + 3.3f, 9), new Vector3(0.12f, 0.2f, 3.6f), GO_D, 1);
            // biển tên trên cửa: nền xanh rêu viền đồng + 9 ô Rubik
            L.O(0); L.Hop(W(xF - 0.08f, y0 + 0.618f + ct * 3 - 1.0f, 9), new Vector3(0.1f, 1.3f, 6.85f), M("#2f5d4f"), 1);
            L.Hop(W(xF - 0.06f, y0 + 0.618f + ct * 3 - 1.0f, 9), new Vector3(0.1f, 1.5f, 7.1f), DONG, 1);
            for (int i = 0; i < 9; i++)
            {
                L.O(0, 3);
                L.Hop(W(xF - 0.16f, y0 + 0.618f + ct * 3 - 1.0f + (i / 3 - 1) * 0.36f, 9 + (i % 3 - 1) * 0.36f - 2.4f), new Vector3(0.06f, 0.32f, 0.32f), RUBIK[(i * 7) % 6], 1);
            }
            // ── 2 cánh nhà ngang 2 tầng hướng ra cổng (sân trong ở giữa)
            foreach (float z in new[] { -14.5f, 32.5f })
            {
                Vector3 tw = W(-34, 0, z);
                Vector3 mt = z < 9 ? Vector3.forward : Vector3.back;   // mặt trước cánh nhìn vào sân
                KhoiNha(L, tw, mt, 26, 8, y0, 2, ct, KEM);
                Mai(L, tw, Vector3.right, 13, 4, y0 + 0.618f + 2 * ct + 0.3f, NGOI);
                // hành lang cột phía sân
                for (int i = 0; i < 8; i++)
                {
                    float x = -45 + i * 3.4f;
                    L.O(7); L.Tru(W(x, y0 + 0.618f, z + (z < 9 ? 5.6f : -5.6f)), 0.2f, 0.18f, ct - 0.2f, 10, KEM_S, 1);
                }
                L.O(7); L.Hop(W(-34, y0 + 0.618f + ct - 0.1f, z + (z < 9 ? 5.0f : -5.0f)), new Vector3(27, 0.24f, 2.4f), KEM_S, 1);
                L.O(2); L.Hop(W(-34, y0 + 0.618f + ct + 0.1f, z + (z < 9 ? 5.0f : -5.0f)), new Vector3(27.3f, 0.16f, 2.6f), NGOI, 0.9f);
                L.O(3); L.Hop(W(-34, y0 + 0.31f, z + (z < 9 ? 5.0f : -5.0f)), new Vector3(27, 0.618f, 2.4f), DA_AM, 1.618f);
            }
            // ── sân trong: lối lát đá giữa từ cổng tới cửa chính, sân cờ tròn
            L.O(3);
            L.Tu(W(CONG.x, FLAT + 0.04f, 9 + 3.09f), W(xF - 3, FLAT + 0.04f, 9 + 3.09f), W(xF - 3, FLAT + 0.04f, 9 - 3.09f), W(CONG.x, FLAT + 0.04f, 9 - 3.09f), DA_AM, 1.618f, Vector3.up);
            Vector3 co = W(-40, 0, 9);
            L.Dia(co + Vector3.up * (FLAT + 0.05f), 0, 4.236f, 55, KEM, 1.618f);
            L.O(7); L.Tru(co + Vector3.up * FLAT, 1.0f, 0.9f, 0.618f, 16, KEM_S, 1);
            L.O(0); L.Tru(co + Vector3.up * (FLAT + 0.6f), 0.07f, 0.045f, 11.09f, 8, M("#d9d9dc"), 1, true, DONG);
            // ── cổng trường (4 trụ, xà, mái, biển + 9 ô Rubik), bậc, tường rào song sắt
            float xg = CONG.x;
            L.O(7);
            L.Hop(W(xg - 1.5f, FLAT + 0.19f, CONG.y), new Vector3(3, 0.38f, 12.36f), DA_AM, 1.618f);
            L.Hop(W(xg - 2.6f, FLAT + 0.095f, CONG.y), new Vector3(0.8f, 0.19f, 12.36f), DA_AM_D, 1.618f);
            float yC = FLAT + 0.38f;
            foreach (float s in new[] { -1f, 1f })
            {
                foreach (var (dz, cao) in new[] { (3.09f, 6.85f), (6.18f, 4.236f) })
                {
                    Vector3 p = W(xg, yC, CONG.y + s * dz);
                    L.O(7); L.Hop(p + Vector3.up * 0.3f, new Vector3(1.236f, 0.6f, 1.236f), DA_AM, 1);
                    L.O(1); L.Hop(p + Vector3.up * (cao / 2), new Vector3(1.0f, cao, 1.0f), KEM, 1.618f);
                    L.O(7); L.Hop(p + Vector3.up * (cao + 0.1f), new Vector3(1.3f, 0.2f, 1.3f), KEM_S, 1);
                    Mai(L, p, Vector3.forward, 0.65f, 0.65f, cao + 0.2f + yC - yC, NGOI_D, 0.236f);
                }
            }
            // xà chính + mái + biển
            L.O(7); L.Hop(W(xg, yC + 5.6f, CONG.y), new Vector3(0.8f, 0.6f, 6.2f), KEM_S, 1);
            Mai(L, W(xg, 0, CONG.y), Vector3.forward, 3.6f, 0.9f, yC + 5.95f, NGOI);
            L.O(0); L.Hop(W(xg - 0.42f, yC + 4.75f, CONG.y), new Vector3(0.1f, 1.1f, 5.4f), M("#2f5d4f"), 1);
            L.Hop(W(xg - 0.40f, yC + 4.75f, CONG.y), new Vector3(0.1f, 1.26f, 5.6f), DONG, 1);
            for (int i = 0; i < 9; i++)
            {
                L.O(0, 3);
                L.Hop(W(xg - 0.5f, yC + 4.75f + (i / 3 - 1) * 0.3f, CONG.y + (i % 3 - 1) * 0.3f), new Vector3(0.06f, 0.27f, 0.27f), RUBIK[(i * 5) % 6], 1);
            }
            foreach (float s in new[] { -1f, 1f })
            { L.O(7); L.Hop(W(xg, yC + 3.4f, CONG.y + s * 4.64f), new Vector3(0.6f, 0.42f, 2.2f), KEM_S, 1); }
            // tường rào: chân tường 0,618 m + song sắt cách 0,382 m (không moiré) + trụ mỗi 4,236 m
            foreach (float s in new[] { -1f, 1f })
            {
                float z0 = CONG.y + s * 6.8f, z1 = s > 0 ? 39 : -39;
                float dai = Mathf.Abs(z1 - z0), zc = (z0 + z1) / 2;
                L.O(7); L.Hop(W(xg, FLAT + 0.309f, zc), new Vector3(0.42f, 0.618f, dai), KEM_S, 1);
                L.O(0);
                for (float z = Mathf.Min(z0, z1); z <= Mathf.Max(z0, z1); z += 0.382f)
                    L.Hop(W(xg, FLAT + 0.618f + 0.5f, z), new Vector3(0.035f, 1.0f, 0.035f), SAT, 1);
                L.Hop(W(xg, FLAT + 1.618f, zc), new Vector3(0.05f, 0.06f, dai), SAT, 1);
                for (float z = Mathf.Min(z0, z1); z <= Mathf.Max(z0, z1) + 0.01f; z += 4.236f)
                { L.O(7); L.Hop(W(xg, FLAT + 0.85f, z), new Vector3(0.6f, 1.7f, 0.6f), KEM, 1); }
            }
            L.Vat(goc, "Truong", khoi, true, true);
            // đèn ở 2 trụ cổng chính
            var Lden = new Luoi();
            foreach (float s in new[] { -1f, 1f }) CotDen(Lden, W(xg - 1.8f, FLAT + 0.38f, CONG.y + s * 4.64f), 2.618f);
            Lden.Vat(goc, "DenCong", khoi, true, true);
        }

        // ════════════════ 13 NHÀ Ở QUANH ĐƯỜNG VÒNG ════════════════
        static readonly string[] PASTEL = { "#f3e3a0", "#cfe0e6", "#f3cfd6", "#d4e6bf", "#efe3c8", "#f6d9b8" };
        void NhaO()
        {
            var L = new Luoi();
            int i = 0;
            foreach (var lo in LOTS)
            {
                if (!lo.coNha) continue;
                var rnd = new System.Random(lo.j * 31 + 7);
                Vector2 c = LoToWeb(lo, 0, (-LOT_L / 2 + LOT_BACK + HOUSE_V1) / 2);
                Vector2 tr = LoToWeb(lo, 0, 1) - LoToWeb(lo, 0, 0);
                Vector3 truoc = new Vector3(tr.x, 0, -tr.y).normalized;
                Vector3 tam = W(c, 0);
                Color tuong = M(PASTEL[(lo.j * 5) % PASTEL.Length]);
                int tang = rnd.NextDouble() < 0.618 ? 2 : 1;
                KhoiNha(L, tam, truoc, HOUSE_W, HOUSE_D, FLAT, tang, 3.4f, tuong);
                Mai(L, tam, Vector3.Cross(truoc, Vector3.up), HOUSE_W / 2, HOUSE_D / 2, FLAT + 0.618f + tang * 3.4f + 0.2f, rnd.NextDouble() < 0.5 ? NGOI : M("#d8754f"));
                // cửa đi + mái hiên nhỏ + bậc
                Vector3 fc = tam + truoc * (HOUSE_D / 2);
                L.O(5); L.Hop(fc + truoc * 0.05f + Vector3.up * (FLAT + 0.618f + 1.2f), new Vector3(1.4f, 2.4f, 0.1f), Quaternion.LookRotation(truoc), GO_D, 1);
                L.O(2); L.Hop(fc + truoc * 0.8f + Vector3.up * (FLAT + 0.618f + 2.75f), new Vector3(2.8f, 0.12f, 1.6f), Quaternion.LookRotation(truoc) * Quaternion.Euler(-15, 0, 0), NGOI_D, 0.9f);
                L.O(7); L.Hop(fc + truoc * 0.6f + Vector3.up * (FLAT + 0.31f), new Vector3(2.2f, 0.618f, 1.2f), Quaternion.LookRotation(truoc), DA_AM, 1);
                // lối đi lát đá từ cửa ra đường
                Vector2 a = LoToWeb(lo, 0, HOUSE_V1), b = LoToWeb(lo, 0, LOT_L / 2);
                Vector3 pa = W(a, FLAT + 0.04f), pb = W(b, FLAT + 0.04f);
                Vector3 ng = Vector3.Cross(truoc, Vector3.up) * 0.8f;
                L.O(3); L.Tu(pa - ng, pa + ng, pb + ng, pb - ng, KEM, 1.618f, Vector3.up);
                // hàng rào gỗ thấp mặt tiền lô (chừa cổng 1,618 m)
                for (float u = -LOT_W / 2 + 0.5f; u < LOT_W / 2; u += 1.618f)
                {
                    if (Mathf.Abs(u) < 1.2f) continue;
                    Vector2 pw = LoToWeb(lo, u, LOT_L / 2 - 0.5f);
                    if (Vector2.Distance(pw, PLAZA_C) < PLAZA_RO + 2.6f || Vector2.Distance(pw, BODHI) < 9) continue;
                    Vector3 p = W(pw, FLAT);
                    L.O(5); L.Hop(p + Vector3.up * 0.45f, new Vector3(0.09f, 0.9f, 0.09f), TRANG * 0.9f, 1);
                }
                foreach (float s in new[] { -1f, 1f })
                {
                    if (Vector2.Distance(LoToWeb(lo, s * LOT_W / 4, LOT_L / 2 - 0.5f), PLAZA_C) < PLAZA_RO + 8 || Vector2.Distance(LoToWeb(lo, s * LOT_W / 4, LOT_L / 2 - 0.5f), BODHI) < 12) continue;
                    Vector3 p0 = W(LoToWeb(lo, s * 1.2f, LOT_L / 2 - 0.5f), FLAT), p1 = W(LoToWeb(lo, s * (LOT_W / 2 - 0.5f), LOT_L / 2 - 0.5f), FLAT);
                    L.O(5); L.Hop((p0 + p1) / 2 + Vector3.up * 0.62f, new Vector3((p1 - p0).magnitude, 0.08f, 0.06f), Quaternion.LookRotation(Vector3.Cross(truoc, Vector3.up)) * Quaternion.Euler(0, 90, 0), TRANG * 0.9f, 1);
                }
                i++;
            }
            L.Vat(goc, "NhaO", khoi, true, true);
        }

        // ════════════════ CÂY ════════════════
        public readonly List<Vector3> ViTriCay = new();
        void CayCoi()
        {
            var vl = VL.Lay("Cay");
            // bồ đề + bồ đoàn + bệ thiền
            var Lb = new Luoi();
            Cay.Dung(Lb, Cay.Kieu.BoDe, W(BODHI, FLAT), 17, 1, 2026);
            Lb.Vat(goc, "BoDe", vl, true, true);
            var Lk = new Luoi();
            Vector3 ghe = W(BODHI_SEAT, FLAT);
            Lk.O(7); Lk.Tru(ghe, 1.618f, 1.618f, 0.12f, 34, DA_AM, 1, true, KEM);
            Lk.O(0); Lk.Tru(ghe + Vector3.up * 0.12f, 0.38f, 0.36f, 0.15f, 16, M("#c99a3c"), 1);
            Lk.O(1); Lk.Dia(W(BODHI, FLAT + 0.02f), 0, 4.236f, 34, M("#6b5a3e"), 1, null, M("#557a3a"));
            Lk.Vat(goc, "BeThien", khoi, false, true);

            // phượng trong sân trường, bàng dọc đường vòng, thông/bàng trên đồi
            var cum = new Dictionary<Vector2Int, Luoi>();
            void Trong(Cay.Kieu k, float x, float z, float tl, int seed)
            {
                var key = new Vector2Int(Mathf.FloorToInt(x / 89), Mathf.FloorToInt(z / 89));
                if (!cum.TryGetValue(key, out var L)) cum[key] = L = new Luoi();
                Vector3 p = W(x, Cao(x, z) - 0.1f, z);
                Cay.Dung(L, k, p, seed * 37 % 360, tl, seed);
                ViTriCay.Add(p);
            }
            int sd = 1;
            foreach (var (x, z) in new[] { (-50f, -3f), (-50f, 21f), (-30f, -3f), (-30f, 21f) }) Trong(Cay.Kieu.Phuong, x, z, 1, sd++);
            // dọc mép ngoài vỉa hè đường vòng: chỉ ở khe giữa các lô và trước lô
            for (int k = 0; k < 55; k++)
            {
                float a = k * 2 * Mathf.PI / 55 + 0.03f;
                var p = Polar(RING_ROAD_R - ROAD_W / 2 - 2.9f, a);
                if (Vector2.Distance(p, PLAZA_C) < PLAZA_RO + 4 || KHOI_A.Contains(p) || RoadDistRadial(p) < 5) continue;
                Trong(k % 3 == 0 ? Cay.Kieu.Phuong : Cay.Kieu.Bang, p.x, p.y, 0.86f, sd++);
            }
            // vườn sau nhà + đồi ngoài thị trấn (rải theo góc vàng, tránh đường/lô/hồ)
            var rnd = new System.Random(55);
            for (int k = 0; k < 400 && sd < 233; k++)
            {
                float r = Mathf.Sqrt((float)rnd.NextDouble()) * 270, a = k * 2.39996f;
                var p = Polar(r, a);
                if (r < LOT_R0 - 2 || TrongNha(p.x, p.y, 3) || RoadDist(p.x, p.y) < ROAD_W / 2 + 4) continue;
                if (Vector2.Distance(p, PLAZA_C) < PLAZA_RO + 8 || Vector2.Distance(p, BODHI) < 13 || LagoonDist(p.x, p.y) < 4) continue;
                if (TrongLo(p.x, p.y) && rnd.NextDouble() < 0.5) continue;
                float h = Cao(p.x, p.y); if (h < 1.0f) continue;
                Trong(h > 9 ? Cay.Kieu.Thong : (rnd.NextDouble() < 0.3 ? Cay.Kieu.Phuong : Cay.Kieu.Bang), p.x, p.y, 0.8f + (float)rnd.NextDouble() * 0.5f, sd++);
            }
            foreach (var kv in cum) kv.Value.Vat(goc, $"Cay_{kv.Key.x}_{kv.Key.y}", vl, true, true);
        }

        static float RoadDistRadial(Vector2 p)
        {
            float d = 1e9f;
            for (int k = 0; k < ZONES_N; k++)
            {
                float a = ZoneAngle(k), c = Mathf.Cos(a), s = Mathf.Sin(a), t = Mathf.Clamp(p.x * c + p.y * s, R0[k], RING - 20);
                d = Mathf.Min(d, Vector2.Distance(p, new Vector2(c * t, s * t)));
            }
            return d;
        }

        // đèn đường vòng: 21 cột trên vỉa hè ngoài
        void DenDuong()
        {
            var L = new Luoi();
            for (int k = 0; k < 21; k++)
            {
                float a = k * 2 * Mathf.PI / 21 + 0.11f;
                var p = Polar(RING_ROAD_R + ROAD_W / 2 + 0.8f, a);
                if (Vector2.Distance(p, PLAZA_C) < PLAZA_RO + 2) continue;
                CotDen(L, W(p, TOWN_Y), 4.236f);
            }
            L.Vat(goc, "DenDuong", khoi, true, true);
        }

        /// <summary>Có cỏ ở (web x, z)? — đất trống trong thị trấn và trên đồi, trừ đường/vỉa hè/sân lát/nền nhà/hồ.</summary>
        public static bool LaCo(float x, float z)
        {
            float h = Cao(x, z);
            if (h < 0.55f) return false;
            if (RoadDist(x, z) < ROAD_W / 2 + 1.618f + 0.3f) return false;
            var p = new Vector2(x, z);
            float dp = Vector2.Distance(p, PLAZA_C);
            if (dp < PLAZA_RO + 0.3f) return dp > 4.3f && dp < 5.85f;          // chỉ bồn hoa quanh bệ tượng
            if (x > PLAZA_C.x && x < CONG.x + 0.5f && Mathf.Abs(z - CONG.y) < 10 / Phi.P + 0.5f) return false;
            if (TrongNha(x, z, 0.8f)) return false;
            if (Vector2.Distance(p, BODHI_SEAT) < 1.9f || Vector2.Distance(p, BODHI) < 2.2f) return false;
            // trường: các khối nhà, lối giữa, sân cờ, nền cổng
            if (x > -21 && x < -8 && z > -18.5f && z < 36.5f) return false;
            if (x > -24.2f && x < -8 && z > 2.5f && z < 15.5f) return false;
            if (x > -47.5f && x < -20.5f && ((z > -19 && z < -4) || (z > 22 && z < 37))) return false;
            if (x > CONG.x - 3.2f && x < -24 && Mathf.Abs(z - 9) < 3.4f) return false;
            if (Vector2.Distance(p, new Vector2(-40, 9)) < 4.5f) return false;
            if (Mathf.Abs(x - CONG.x) < 0.5f && Mathf.Abs(z) < 39.5f) return false;
            if (x > -8 && KHOI_A.Contains(p)) return true;
            // lô đất: lối đi
            foreach (var lo in LOTS)
            {
                if (!lo.coNha) continue;
                var q = WebToLo(lo, x, z);
                if (Mathf.Abs(q.x) < 1.1f && q.y > HOUSE_V1 - 0.5f && q.y < LOT_L / 2 + 0.5f) return false;
            }
            return true;
        }

        /// <summary>Độ cao gốc cỏ: bồn hoa quanh tượng cao hơn sân.</summary>
        public static float NenCo(float x, float z)
        {
            float dp = Vector2.Distance(new Vector2(x, z), PLAZA_C);
            if (dp < PLAZA_RO) return TOWN_Y + 0.42f;
            return Cao(x, z) - 0.02f;
        }
    }
}
