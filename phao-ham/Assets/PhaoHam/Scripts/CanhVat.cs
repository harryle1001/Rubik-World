using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace PhaoHam
{
    /// <summary>Cảnh vật sống quanh đảo — CHỈ hình ảnh, chỉ chạy trên máy có màn hình, không đồng bộ mạng:
    ///  • Hải âu: từng đàn lượn vòng/số 8 quanh đảo và trên vùng chiếm giữa bản đồ, nghiêng cánh theo khúc cua,
    ///    lúc vỗ lúc lượn (shader CanhVat). Vẽ hàng loạt bằng GPU instancing — 1 lệnh vẽ cho mọi con.
    ///  • Cá chuồn: thỉnh thoảng một đàn phóng khỏi mặt nước trước mặt camera, lượn 26–68 m rồi lặn.
    ///  • Cầu vồng: trời mưa nhẹ / nhiều mây, phía đối diện mặt trời (cung 42°), hiện/tắt dần 2,6 s.
    ///  • Đèn hải đăng: chùm sáng quay + quầng đèn khi hoàng hôn, nhiều mây, mưa.
    /// Mật độ theo CaiDat.MatDoHieuUng (điện thoại / chất lượng thấp ít hơn); xa camera thì bỏ không vẽ.</summary>
    public class CanhVat : MonoBehaviour
    {
        public static CanhVat I;

        const int ToiDaChim = 178, ToiDaCa = 42;
        const float TamChim = 1300;                  // đàn xa hơn thì không vẽ (m)

        Mesh meshChim, meshCa;
        Material vlChim, vlCa;
        RenderParams rpChim, rpCa;
        readonly Matrix4x4[] mtChim = new Matrix4x4[ToiDaChim], mtCa = new Matrix4x4[ToiDaCa];

        class DanChim { public Vector3 tam; public float bk, cao, toc, pha; public int so; public bool soTam; }
        readonly List<DanChim> dans = new();

        struct CaChuon { public Vector3 p0, huong; public float dai, cao, tg, cho, t; public bool bay; }
        readonly CaChuon[] cas = new CaChuon[ToiDaCa];
        float henCa = 4.2f;

        Transform cauVong; Material vlCauVong; float cvHien;
        class Den { public Transform chum, quang; }
        readonly List<Den> dens = new();
        Material vlChum, vlQuang; float denHien;

        static readonly int idCuongDo = Shader.PropertyToID("_CuongDo");

        public void Dung(TheGioi tg)
        {
            I = this;
            vlChim = HieuUng.VatLieu("HaiAu"); vlCa = HieuUng.VatLieu("CaChuon");
            if (vlChim != null && vlCa != null && SystemInfo.supportsInstancing)
            {
                meshChim = TaoHaiAu(); meshCa = TaoCaChuon();
                var bien = new Bounds(Vector3.zero, new Vector3(6000, 1100, 6000));
                rpChim = new RenderParams(vlChim) { worldBounds = bien, shadowCastingMode = ShadowCastingMode.Off, receiveShadows = false };
                rpCa = new RenderParams(vlCa) { worldBounds = bien, shadowCastingMode = ShadowCastingMode.Off, receiveShadows = false };
                TaoDanChim(tg);
            }
            TaoCauVong();
            TaoDenHaiDang(tg);
        }

        void OnDestroy() { if (I == this) I = null; }

        void LateUpdate()
        {
            var cam = Camera.main;
            if (cam == null) return;
            float dt = Time.deltaTime;
            if (meshChim != null) { VeChim(cam); VeCa(cam, dt); }
            CapNhatCauVong(cam, dt);
            CapNhatDen(cam, dt);
        }

        // ═════════════ hải âu

        void TaoDanChim(TheGioi tg)
        {
            var rd = new System.Random(26);
            float Ng() => (float)rd.NextDouble();
            for (int i = 0; i < tg.daos.Count; i++)
            {
                var kieu = i < tg.kieuDaos.Count ? tg.kieuDaos[i] : TheGioi.KieuDao.CatDua;
                if (kieu == TheGioi.KieuDao.CatDua && i % 2 == 1) continue;     // đảo cát: cách một đảo có một đàn
                var (tam, r) = tg.daos[i];
                float cao = 26 + Ng() * 42 + kieu switch { TheGioi.KieuDao.VachDa => r * 0.618f, TheGioi.KieuDao.DaNhon => 42, _ => 0 };
                dans.Add(new DanChim
                {
                    tam = tam, bk = r * (1.16f + Ng() * 0.46f), cao = cao, toc = (11 + Ng() * 5) * (Ng() < 0.5f ? 1 : -1),
                    pha = Ng() * 6.28f, so = 5 + (int)(Ng() * 4), soTam = Ng() < 0.382f,
                });
            }
            // một đàn lớn trên vùng chiếm giữa bản đồ — nơi người chơi nhìn nhiều nhất
            dans.Add(new DanChim { tam = Vector3.zero, bk = 160, cao = 68, toc = 13, pha = 0, so = 8, soTam = true });
        }

        Vector3 ViTri(DanChim d, float th, int k)
        {
            float lech = 1 + 0.16f * Mathf.Sin(th * 2 + k * 1.3f) + k * 0.026f;
            float x = Mathf.Cos(th), z = d.soTam ? Mathf.Sin(th * 2) * 0.618f : Mathf.Sin(th);
            float y = d.cao + 4.2f * Mathf.Sin(th * 1.618f + k) + (k % 3) * 1.6f;
            return d.tam + new Vector3(x * d.bk * lech, y, z * d.bk * lech);
        }

        void VeChim(Camera cam)
        {
            Vector3 cp = cam.transform.position;
            float md = CaiDat.MatDoHieuUng, t = Time.time;
            int n = 0;
            foreach (var d in dans)
            {
                Vector3 k0 = d.tam - cp; k0.y = 0;
                if (k0.sqrMagnitude > (TamChim + d.bk) * (TamChim + d.bk)) continue;
                int so = Mathf.Max(2, Mathf.RoundToInt(d.so * md));
                for (int k = 0; k < so && n < ToiDaChim; k++)
                {
                    float th = d.pha + t * d.toc / d.bk + k * 0.236f + Mathf.Sin(k * 2.6f) * 0.1f;
                    float buoc = 0.01f * Mathf.Sign(d.toc);
                    Vector3 p = ViTri(d, th, k), p2 = ViTri(d, th + buoc, k), p3 = ViTri(d, th + buoc * 2, k);
                    Vector3 f1 = p2 - p, f2 = p3 - p2;
                    if (f1.sqrMagnitude < 1e-6f) continue;
                    // nghiêng cánh vào phía trong khúc cua (rẽ phải → cánh phải hạ)
                    float re = Vector3.SignedAngle(new Vector3(f1.x, 0, f1.z), new Vector3(f2.x, 0, f2.z), Vector3.up);
                    float nghieng = Mathf.Clamp(-re * 16, -42, 42);
                    var q = Quaternion.LookRotation(f1.normalized, Vector3.up) * Quaternion.Euler(0, 0, nghieng);
                    mtChim[n++] = Matrix4x4.TRS(p, q, Vector3.one * 1.236f);
                }
            }
            if (n > 0) Graphics.RenderMeshInstanced(rpChim, meshChim, 0, mtChim, n);
        }

        /// <summary>Hải âu hoạt hình: thân trắng, đầu tròn, mỏ vàng, cánh xám gãy khúc, đầu cánh đen. Sải cánh 2,2 m (×1,236 khi vẽ).
        /// Alpha đỉnh = trọng số vỗ cánh (0 gốc cánh → 1 đầu cánh).</summary>
        static Mesh TaoHaiAu()
        {
            var lm = new TheGioi.LuoiMau();
            Color trang = new(0.97f, 0.97f, 0.95f), xam = new(0.74f, 0.77f, 0.82f), den = new(0.14f, 0.14f, 0.16f), vang = new(1f, 0.78f, 0.2f);
            lm.lay = 0;
            lm.Lang(new Vector3(0, 0, -0.42f), new Vector3(0, 0.02f, 0.36f), 0.15f, 0.12f, 6, trang);     // thân
            lm.Lang(new Vector3(0, 0.02f, 0.36f), new Vector3(0, 0.08f, 0.58f), 0.12f, 0.07f, 6, trang);  // đầu
            lm.Lang(new Vector3(0, 0.06f, 0.56f), new Vector3(0, 0.03f, 0.74f), 0.04f, 0.005f, 4, vang);  // mỏ
            lm.Tam2(new Vector3(-0.13f, 0, -0.36f), new Vector3(0, 0.01f, -0.68f), new Vector3(0.13f, 0, -0.36f), trang, xam, trang, 0, 0, 0);   // đuôi
            foreach (float s in new[] { -1f, 1f })
            {
                Vector3 gT = new(0.1f * s, 0.04f, 0.16f), gS = new(0.1f * s, 0.04f, -0.16f);
                Vector3 kT = new(0.62f * s, 0.08f, 0.1f), kS = new(0.62f * s, 0.08f, -0.22f);
                Vector3 dT = new(0.9f * s, 0.04f, -0.12f), dau = new(1.1f * s, 0, -0.36f), dS = new(0.86f * s, 0.04f, -0.3f);
                lm.Tam2(gT, kT, kS, xam, xam, xam, 0, 0.42f, 0.42f);
                lm.Tam2(gT, kS, gS, xam, xam, xam, 0, 0.42f, 0);
                lm.Tam2(kT, dT, dS, xam, den, den, 0.42f, 0.8f, 0.8f);
                lm.Tam2(kT, dS, kS, xam, den, xam, 0.42f, 0.8f, 0.42f);
                lm.Tam2(dT, dau, dS, den, den, den, 0.8f, 1, 0.8f);
            }
            return lm.Tao("HaiAu");
        }

        // ═════════════ cá chuồn

        void VeCa(Camera cam, float dt)
        {
            float md = CaiDat.MatDoHieuUng;
            if ((henCa -= dt) <= 0)
            {
                henCa = Random.Range(2.6f, 6.8f) / Mathf.Max(md, 0.382f);
                PhongDan(cam, md);
            }
            int n = 0;
            for (int i = 0; i < cas.Length; i++)
            {
                ref var c = ref cas[i];
                if (!c.bay) continue;
                c.t += dt;
                if (c.t < c.cho) continue;
                float tau = (c.t - c.cho) / c.tg;
                if (tau >= 1) { c.bay = false; continue; }
                Vector3 p = ViTriCa(c, tau), p2 = ViTriCa(c, Mathf.Min(tau + 0.02f, 1));
                Vector3 v = p2 - p;
                var q = v.sqrMagnitude > 1e-6f ? Quaternion.LookRotation(v.normalized, Vector3.up) : Quaternion.LookRotation(c.huong);
                if (n < ToiDaCa) mtCa[n++] = Matrix4x4.TRS(p, q, Vector3.one * 2.618f);
            }
            if (n > 0) Graphics.RenderMeshInstanced(rpCa, meshCa, 0, mtCa, n);
        }

        static Vector3 ViTriCa(in CaChuon c, float tau)
        {
            // lên nhanh, lượn dài sát mặt nước, cuối cùng cắm xuống; hai lần chạm đuôi nảy lên (pha 0,382)
            float cung = Mathf.Pow(Mathf.Sin(Mathf.PI * tau), 0.618f);
            float nay = 1 - 0.236f * Mathf.Exp(-Mathf.Pow((tau - 0.618f) * 8, 2));
            return c.p0 + c.huong * c.dai * tau + Vector3.up * (c.cao * cung * nay - 0.36f);
        }

        void PhongDan(Camera cam, float md)
        {
            var ct = cam.transform;
            if (ct.position.y < 0.5f || KhoGiu()) return;
            Vector3 f = ct.forward; f.y = 0;
            if (f.sqrMagnitude < 1e-4f) return;
            f.Normalize();
            Vector3 tam = ct.position + f * Random.Range(42f, 160f) + Vector3.Cross(Vector3.up, f) * Random.Range(-42f, 42f);
            tam.y = 0;
            if (TheGioi.I != null)
                foreach (var d in TheGioi.I.daos)
                {
                    Vector3 k = tam - d.tam; k.y = 0;
                    if (k.magnitude < d.r * 1.25f + 26) return;       // không phóng trên đảo/bãi cạn
                }
            // bay ngang qua tầm nhìn (vuông góc hướng camera ± 24°)
            Vector3 huong = Quaternion.Euler(0, Random.Range(-24f, 24f), 0) * Vector3.Cross(Vector3.up, f) * (Random.value < 0.5f ? 1 : -1);
            int so = Mathf.Max(2, Mathf.RoundToInt(Random.Range(3, 8) * md));
            for (int i = 0, k = 0; i < cas.Length && k < so; i++)
            {
                if (cas[i].bay) continue;
                Vector2 lech = Random.insideUnitCircle * 6.8f;
                float dai = Random.Range(26f, 68f);
                cas[i] = new CaChuon
                {
                    p0 = tam + new Vector3(lech.x, 0, lech.y), huong = Quaternion.Euler(0, Random.Range(-6.8f, 6.8f), 0) * huong,
                    dai = dai, cao = Random.Range(1.6f, 3.2f), tg = dai / Random.Range(16f, 26f), cho = k * 0.16f + Random.value * 0.26f, t = 0, bay = true,
                };
                k++;
            }
        }

        /// <summary>Mưa nặng hạt / gió mạnh: cá chuồn ít ra.</summary>
        static bool KhoGiu() => ThoiTiet.KieuHienTai == ThoiTiet.Kieu.MuaNhe && Random.value < 0.618f;

        /// <summary>Cá chuồn: thân thoi lưng xanh bụng bạc, vây ngực to như cánh (alpha = rung), đuôi chẻ. Dài 0,36 m (×2,618 khi vẽ).</summary>
        static Mesh TaoCaChuon()
        {
            var lm = new TheGioi.LuoiMau();
            Color lung = new(0.16f, 0.36f, 0.66f), bung = new(0.86f, 0.9f, 0.94f), vay = new(0.62f, 0.82f, 0.96f);
            lm.lay = 0;
            lm.Lang(new Vector3(0, 0, -0.16f), new Vector3(0, 0.01f, 0.12f), 0.042f, 0.036f, 6, lung);
            lm.Lang(new Vector3(0, 0.01f, 0.12f), new Vector3(0, 0, 0.18f), 0.036f, 0.004f, 6, bung);
            lm.Lang(new Vector3(0, -0.01f, -0.16f), new Vector3(0, 0, 0.1f), 0.03f, 0.03f, 5, bung);
            foreach (float s in new[] { -1f, 1f })
            {   // vây ngực dang rộng
                Vector3 g0 = new(0.03f * s, 0.01f, 0.08f), g1 = new(0.03f * s, 0.01f, 0.02f);
                Vector3 m0 = new(0.2f * s, 0.03f, 0.02f), m1 = new(0.18f * s, 0.02f, -0.1f);
                lm.Tam2(g0, m0, m1, vay, vay, vay, 0, 1, 1);
                lm.Tam2(g0, m1, g1, vay, vay, vay, 0, 1, 0);
            }
            // đuôi chẻ (thùy dưới dài hơn)
            lm.Tam2(new Vector3(0, 0, -0.15f), new Vector3(0, 0.07f, -0.26f), new Vector3(0, 0.01f, -0.2f), lung, lung, lung, 0, 0, 0);
            lm.Tam2(new Vector3(0, 0, -0.15f), new Vector3(0, -0.01f, -0.2f), new Vector3(0, -0.1f, -0.3f), lung, lung, lung, 0, 0, 0);
            return lm.Tao("CaChuon");
        }

        // ═════════════ cầu vồng

        void TaoCauVong()
        {
            var goc = HieuUng.VatLieu("CauVong");
            if (goc == null) return;
            vlCauVong = new Material(goc);                  // bản riêng — đổi _CuongDo không làm bẩn asset
            const int N = 96;
            var v = new List<Vector3>(); var uv = new List<Vector2>(); var t = new List<int>();
            for (int i = 0; i <= N; i++)
            {
                float a = Mathf.PI * i / N;
                var d = new Vector3(Mathf.Cos(a), Mathf.Sin(a), 0);
                v.Add(d * 0.93f); uv.Add(new Vector2(i / (float)N, 0));
                v.Add(d * 1.0f); uv.Add(new Vector2(i / (float)N, 1));
                if (i < N) { int k = i * 2; t.AddRange(new[] { k, k + 1, k + 3, k, k + 3, k + 2 }); }
            }
            var m = new Mesh { name = "CauVong" };
            m.SetVertices(v); m.SetUVs(0, uv); m.SetTriangles(t, 0);
            m.bounds = new Bounds(Vector3.zero, Vector3.one * 2.2f);
            var g = new GameObject("CauVong");
            g.transform.SetParent(transform, false);
            g.AddComponent<MeshFilter>().sharedMesh = m;
            var mr = g.AddComponent<MeshRenderer>(); mr.sharedMaterial = vlCauVong;
            mr.shadowCastingMode = ShadowCastingMode.Off; mr.receiveShadows = false;
            cauVong = g.transform;
            g.SetActive(false);
        }

        void CapNhatCauVong(Camera cam, float dt)
        {
            if (cauVong == null) return;
            var nang = RenderSettings.sun;
            float muc = ThoiTiet.KieuHienTai switch { ThoiTiet.Kieu.MuaNhe => 0.618f, ThoiTiet.Kieu.NhieuMay => 0.26f, _ => 0f };
            float caoNang = 0;
            if (nang != null)
            {
                caoNang = Mathf.Asin(Mathf.Clamp(-nang.transform.forward.y, -1, 1)) * Mathf.Rad2Deg;
                if (caoNang > 42) muc = 0;                   // nắng cao quá thì cung chìm hẳn dưới chân trời
            }
            else muc = 0;
            cvHien = Mathf.MoveTowards(cvHien, muc, dt / 2.618f);
            bool hien = cvHien > 0.002f;
            if (cauVong.gameObject.activeSelf != hien) cauVong.gameObject.SetActive(hien);
            if (!hien) return;
            vlCauVong.SetFloat(idCuongDo, cvHien);
            // tâm cung = điểm đối nhật; hạ thấp theo độ cao mặt trời (×0,618 cho cung hiện rõ kiểu hoạt hình)
            Vector3 h = nang.transform.forward; h.y = 0;
            if (h.sqrMagnitude < 1e-4f) return;
            h.Normalize();
            const float D = 2618;
            Vector3 cp = cam.transform.position;
            Vector3 tam = cp + h * D + Vector3.down * (D * Mathf.Tan(caoNang * 0.618f * Mathf.Deg2Rad));
            cauVong.SetPositionAndRotation(tam, Quaternion.LookRotation(h, Vector3.up));
            cauVong.localScale = Vector3.one * (D * Mathf.Tan(42 * Mathf.Deg2Rad));
        }

        // ═════════════ đèn hải đăng

        void TaoDenHaiDang(TheGioi tg)
        {
            if (tg.denHaiDang.Count == 0) return;
            var gChum = HieuUng.VatLieu("ChumDen"); var gQuang = HieuUng.VatLieu("QuangDen");
            if (gChum == null || gQuang == null) return;
            vlChum = new Material(gChum); vlQuang = new Material(gQuang);
            var meshChum = TaoChum(); var meshQuang = TaoQuang();
            foreach (var p in tg.denHaiDang)
            {
                var den = new Den();
                den.chum = TaoVat("ChumDen", meshChum, vlChum, p);
                den.quang = TaoVat("QuangDen", meshQuang, vlQuang, p);
                dens.Add(den);
            }
        }

        Transform TaoVat(string ten, Mesh m, Material vl, Vector3 p)
        {
            var g = new GameObject(ten);
            g.transform.SetParent(transform, false);
            g.transform.position = p;
            g.AddComponent<MeshFilter>().sharedMesh = m;
            var mr = g.AddComponent<MeshRenderer>(); mr.sharedMaterial = vl;
            mr.shadowCastingMode = ShadowCastingMode.Off; mr.receiveShadows = false;
            g.SetActive(false);
            return g.transform;
        }

        /// <summary>Hai chùm sáng ngược chiều (thấu kính quay), mỗi chùm là 2 tấm chéo nhau, dài 168 m, loe từ 0,62 m ra 6,8 m.</summary>
        static Mesh TaoChum()
        {
            const float Dai = 168, R0 = 0.62f, R1 = 6.8f;
            var v = new List<Vector3>(); var uv = new List<Vector2>(); var t = new List<int>();
            foreach (float s in new[] { -1f, 1f })
                foreach (var truc in new[] { Vector3.right, Vector3.up })
                {
                    int k = v.Count;
                    v.Add(truc * -R0); v.Add(truc * R0); v.Add(Vector3.forward * Dai * s + truc * R1); v.Add(Vector3.forward * Dai * s - truc * R1);
                    uv.Add(new Vector2(0, 0)); uv.Add(new Vector2(0, 1)); uv.Add(new Vector2(1, 1)); uv.Add(new Vector2(1, 0));
                    t.AddRange(new[] { k, k + 1, k + 2, k, k + 2, k + 3 });
                }
            var m = new Mesh { name = "ChumDen" };
            m.SetVertices(v); m.SetUVs(0, uv); m.SetTriangles(t, 0); m.RecalculateBounds();
            return m;
        }

        static Mesh TaoQuang()
        {
            const float S = 6.8f;
            var m = new Mesh { name = "QuangDen" };
            m.SetVertices(new List<Vector3> { new(-S, -S, 0), new(S, -S, 0), new(S, S, 0), new(-S, S, 0) });
            m.SetUVs(0, new List<Vector2> { new(0, 0), new(1, 0), new(1, 1), new(0, 1) });
            m.SetTriangles(new[] { 0, 2, 1, 0, 3, 2 }, 0);
            m.RecalculateBounds();
            return m;
        }

        void CapNhatDen(Camera cam, float dt)
        {
            if (dens.Count == 0) return;
            float muc = ThoiTiet.KieuHienTai switch
            {
                ThoiTiet.Kieu.HoangHon => 0.618f, ThoiTiet.Kieu.NhieuMay => 0.382f, ThoiTiet.Kieu.MuaNhe => 1f, _ => 0f,
            };
            denHien = Mathf.MoveTowards(denHien, muc, dt / 2.618f);
            bool hien = denHien > 0.002f;
            vlChum.SetFloat(idCuongDo, denHien * 0.618f);
            vlQuang.SetFloat(idCuongDo, denHien * 1.618f);
            var quay = Quaternion.Euler(0, Time.time * 36, 0);        // 1 vòng / 10 s
            Vector3 cp = cam.transform.position;
            foreach (var d in dens)
            {
                if (d.chum.gameObject.activeSelf != hien) { d.chum.gameObject.SetActive(hien); d.quang.gameObject.SetActive(hien); }
                if (!hien) continue;
                d.chum.rotation = quay * Quaternion.Euler(-1.6f, 0, 0);   // chúc nhẹ xuống mặt biển
                d.quang.rotation = Quaternion.LookRotation(d.quang.position - cp, Vector3.up);
            }
        }
    }
}
