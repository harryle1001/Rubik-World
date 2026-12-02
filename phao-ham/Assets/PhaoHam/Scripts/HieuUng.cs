using System.Collections.Generic;
using UnityEngine;

namespace PhaoHam
{
    /// <summary>Hiệu ứng hạt dựng bằng mã: lửa nòng, cột nước, nổ, tia lửa nảy đạn, cháy, bụi đảo, vệt bọt đuôi tàu.
    /// Mọi hiệu ứng nổ/bắn dùng bể tái sử dụng (khóa + cỡ) — không tạo/xóa GameObject trong trận.</summary>
    public static class HieuUng
    {
        static readonly Dictionary<string, Material> cache = new();

        public static Material VatLieu(string ten)
        {
            if (!cache.TryGetValue(ten, out var m) || m == null)
            {
                m = Resources.Load<Material>("VatLieu/" + ten);
                if (m == null) Debug.LogError("[PH] thiếu vật liệu " + ten);
                cache[ten] = m;
            }
            return m;
        }

        public static Gradient DoiMau(Color a, Color b)
        {
            var g = new Gradient();
            g.SetKeys(new[] { new GradientColorKey(a, 0), new GradientColorKey(b, 1) },
                      new[] { new GradientAlphaKey(a.a, 0), new GradientAlphaKey(b.a, 1) });
            return g;
        }

        /// <summary>Ba nấc màu: sáng lên nhanh rồi tắt dần (lửa, chớp nòng).</summary>
        static Gradient BaMau(Color a, Color b, Color c)
        {
            var g = new Gradient();
            g.SetKeys(new[] { new GradientColorKey(a, 0), new GradientColorKey(b, 0.382f), new GradientColorKey(c, 1) },
                      new[] { new GradientAlphaKey(a.a, 0), new GradientAlphaKey(b.a, 0.382f), new GradientAlphaKey(c.a, 1) });
            return g;
        }

        // bể tái sử dụng: mỗi loại hiệu ứng (khóa) giữ sẵn các hệ hạt đã dựng, xong thì tự tắt (stopAction = Disable)
        static readonly Dictionary<string, List<ParticleSystem>> be = new();
        public static int SoHatToiDa = 26;   // điện thoại hạ xuống

        /// <summary>Kiểu vẽ hạt: thường (quay mặt về camera), kéo dài theo vận tốc (tia lửa, giọt nước), nằm ngang (bọt trên mặt nước).</summary>
        public enum Ve : byte { Thuong, KeoDai, NamNgang }

        static ParticleSystem Hat(Vector3 pos, Vector3 huong, string vl, int so, float song, float v0, float v1,
                                  float co0, float co1, Color c0, Color c1, float trongLuc, float goc, float banKinh,
                                  float lon = 1.618f, Transform cha = null, float tuHuy = 6.8f, string khoa = null,
                                  Ve ve = Ve.Thuong, float keo = 0.06f, float gio = 0, Gradient mau = null, float xoay = 0)
        {
            Quaternion q = Quaternion.LookRotation(huong == Vector3.zero ? Vector3.up : huong);
            if (khoa != null) khoa += "_" + co1.ToString("F1");   // mỗi cỡ (lớp tàu) một bể riêng
            if (khoa != null && be.TryGetValue(khoa, out var ds))
            {
                foreach (var cu in ds)
                    if (cu != null && !cu.gameObject.activeSelf)
                    {
                        cu.transform.SetPositionAndRotation(pos, q);
                        if (gio > 0) DatGio(cu, gio);          // gió đổi theo trận
                        cu.gameObject.SetActive(true); cu.Play(true);
                        return cu;
                    }
                if (ds.Count >= 16) return null;   // quá nhiều cùng lúc: bỏ bớt, không tạo thêm
            }
            so = Mathf.Min(so, SoHatToiDa);
            var go = new GameObject("HieuUng");
            if (cha != null) { go.transform.SetParent(cha, false); go.transform.localPosition = pos; }
            else go.transform.position = pos;
            go.transform.rotation = q;
            var ps = go.AddComponent<ParticleSystem>();
            ps.Stop(true, ParticleSystemStopBehavior.StopEmittingAndClear);
            var mn = ps.main;
            mn.duration = 1; mn.loop = cha != null && tuHuy <= 0;
            mn.startLifetime = new ParticleSystem.MinMaxCurve(song * 0.618f, song);
            mn.startSpeed = new ParticleSystem.MinMaxCurve(v0, v1);
            mn.startSize = new ParticleSystem.MinMaxCurve(co0, co1);
            mn.startColor = c0;
            mn.gravityModifier = trongLuc;
            mn.simulationSpace = ParticleSystemSimulationSpace.World;
            mn.maxParticles = Mathf.Max(so * 4, 64);
            mn.startRotation = new ParticleSystem.MinMaxCurve(0, Mathf.PI * 2);
            var em = ps.emission;
            if (mn.loop) em.rateOverTime = so;
            else { em.rateOverTime = 0; em.SetBursts(new[] { new ParticleSystem.Burst(0, (short)so) }); }
            var sh = ps.shape;
            sh.shapeType = ParticleSystemShapeType.Cone; sh.angle = goc; sh.radius = banKinh;
            var col = ps.colorOverLifetime; col.enabled = true; col.color = new ParticleSystem.MinMaxGradient(mau ?? DoiMau(c0, c1));
            var sz = ps.sizeOverLifetime; sz.enabled = true;
            sz.size = new ParticleSystem.MinMaxCurve(1, AnimationCurve.EaseInOut(0, 0.618f, 1, lon));
            if (xoay != 0) { var rl = ps.rotationOverLifetime; rl.enabled = true; rl.z = new ParticleSystem.MinMaxCurve(-xoay, xoay); }
            if (ve == Ve.KeoDai)
            {   // tia lửa/giọt nước chậm dần trong không khí
                var lm = ps.limitVelocityOverLifetime; lm.enabled = true; lm.dampen = 0.16f; lm.limit = v1 * 0.618f;
            }
            if (gio > 0) DatGio(ps, gio);
            var r = go.GetComponent<ParticleSystemRenderer>();
            r.sharedMaterial = VatLieu(vl);
            r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            r.receiveShadows = false;
            if (ve == Ve.KeoDai) { r.renderMode = ParticleSystemRenderMode.Stretch; r.velocityScale = keo; r.lengthScale = 1.618f; }
            else if (ve == Ve.NamNgang) r.renderMode = ParticleSystemRenderMode.HorizontalBillboard;
            ps.Play();
            if (khoa != null)
            {
                mn.stopAction = ParticleSystemStopAction.Disable;
                if (!be.TryGetValue(khoa, out var dsMoi)) be[khoa] = dsMoi = new List<ParticleSystem>();
                dsMoi.Add(ps);
            }
            else if (tuHuy > 0) Object.Destroy(go, tuHuy);
            return ps;
        }

        /// <summary>Khói trôi theo gió của trận (ThoiTiet.Gio).</summary>
        static void DatGio(ParticleSystem ps, float heSo)
        {
            var vo = ps.velocityOverLifetime;
            vo.enabled = true; vo.space = ParticleSystemSimulationSpace.World;
            Vector3 g = ThoiTiet.Gio * heSo;
            vo.x = new ParticleSystem.MinMaxCurve(g.x * 0.618f, g.x);
            vo.y = new ParticleSystem.MinMaxCurve(0, 0);
            vo.z = new ParticleSystem.MinMaxCurve(g.z * 0.618f, g.z);
        }

        static bool It => Game.LaDienThoai;   // điện thoại: bỏ các lớp phụ (tia lửa, mảnh vỡ, bọt vòng)

        /// <summary>Làm nóng: dựng sẵn mọi hiệu ứng (mọi cỡ tàu) + âm thanh ngay ở menu để GPU biên dịch shader
        /// và bể hạt có sẵn — trong trận không còn khựng lần đầu gặp hiệu ứng.</summary>
        public static void LamNong(Vector3 p)
        {
            if (Application.isBatchMode) return;
            foreach (float co in new[] { 0.62f, 1f, 1.62f })
            {
                LuaNong(p, Vector3.forward, co); CotNuoc(p, co);
                foreach (var k in new[] { KieuTrung.Xuyen, KieuTrung.NoManhNho, KieuTrung.NayDan, KieuTrung.Dao }) Trung(p, k, co);
            }
            foreach (float L in new[] { 26f, 42f, 68f }) NoTo(p, L);
            foreach (var ten in new[] { "ban", "nuoc", "trung", "nay", "no", "song" }) AmThanh.Lay(ten);
        }

        public static void LuaNong(Vector3 p, Vector3 huong, float co)
        {
            if (Application.isBatchMode) return;
            // chớp sáng ngắn + lưỡi lửa phụt + khói trắng cuộn trôi theo gió + tia lửa
            Hat(p, huong, "HatCong", 3, 0.1f, 0, 2 * co, 3.2f * co, 4.2f * co, new Color(1, 0.95f, 0.8f, 1), new Color(1, 0.6f, 0.2f, 0), 0, 0, 0.05f, 1.6f, khoa: "LuaNong0");
            Hat(p, huong, "HatCong", 14, 0.16f, 16 * co, 42 * co, 1.6f * co, 2.6f * co, new Color(1, 0.86f, 0.42f, 1), new Color(1, 0.4f, 0.1f, 0), 0, 16, 0.1f, khoa: "LuaNong1",
                mau: BaMau(new Color(1, 0.96f, 0.7f, 1), new Color(1, 0.62f, 0.2f, 0.9f), new Color(0.9f, 0.25f, 0.05f, 0)));
            Hat(p, huong, "HatMo", 12, 3.2f, 2 * co, 6.8f * co, 2.6f * co, 4.2f * co, new Color(1, 1, 1, 0.72f), new Color(0.92f, 0.92f, 0.94f, 0), -0.05f, 26, 0.2f, 2.618f, khoa: "LuaNong2", gio: 1.6f, xoay: 0.62f);
            if (!It) Hat(p, huong, "HatCong", 10, 0.42f, 26 * co, 68 * co, 0.16f * co, 0.26f * co, new Color(1, 0.86f, 0.5f, 1), new Color(1, 0.4f, 0.1f, 0), 0.62f, 10, 0.1f, 1, khoa: "LuaNong3", ve: Ve.KeoDai, keo: 0.042f);
        }

        public static void CotNuoc(Vector3 p, float co)
        {
            if (Application.isBatchMode) return;
            float k = Mathf.Sqrt(co);
            Hat(p, Vector3.up, "HatMo", 26, 1.6f, 10 * k, 26 * k, 1.0f * co, 2.6f * co, new Color(1, 1, 1, 0.92f), new Color(0.85f, 0.95f, 1, 0), 1.6f, 10, 0.3f * co, khoa: "CotNuoc1");
            Hat(p + Vector3.up * 0.2f, Vector3.up, "HatMo", 16, 1.0f, 4 * k, 10 * k, 0.6f * co, 1.6f * co, new Color(0.9f, 0.98f, 1, 0.8f), new Color(1, 1, 1, 0), 1.0f, 68, 0.6f * co, khoa: "CotNuoc2");
            // hơi nước mờ lan rộng, trôi theo gió
            Hat(p + Vector3.up * co, Vector3.up, "HatMo", 6, 3.2f, 1, 2.6f * k, 2.6f * co, 4.2f * co, new Color(0.94f, 0.97f, 1, 0.42f), new Color(1, 1, 1, 0), -0.02f, 42, 0.8f * co, 2.618f, khoa: "CotNuoc3", gio: 1);
            if (It) return;
            // giọt bắn (kéo dài theo vận tốc) + vòng bọt loang trên mặt nước
            Hat(p, Vector3.up, "HatMo", 16, 1.3f, 6 * k, 16 * k, 0.16f * co, 0.3f * co, new Color(0.95f, 0.98f, 1, 0.9f), new Color(1, 1, 1, 0), 2.6f, 42, 0.4f * co, 1, khoa: "CotNuoc4", ve: Ve.KeoDai, keo: 0.06f);
            Hat(new Vector3(p.x, 0.2f, p.z), Vector3.up, "BotHat", 3, 4.2f, 0, 0.6f, 2.6f * co, 4.2f * co, new Color(1, 1, 1, 0.86f), new Color(1, 1, 1, 0), 0, 0, 0.6f * co, 2.618f, khoa: "CotNuoc5", ve: Ve.NamNgang);
        }

        public static void Trung(Vector3 p, KieuTrung k, float co)
        {
            if (Application.isBatchMode) return;
            switch (k)
            {
                case KieuTrung.Xuyen:
                case KieuTrung.NoManh:
                    Hat(p, Vector3.up, "HatCong", 26, 0.42f, 6 * co, 16 * co, 2 * co, 4.2f * co, new Color(1, 0.8f, 0.3f, 1), new Color(1, 0.3f, 0.05f, 0), 0, 90, 0.5f, khoa: "Trung1",
                        mau: BaMau(new Color(1, 0.94f, 0.66f, 1), new Color(1, 0.55f, 0.15f, 0.9f), new Color(0.8f, 0.2f, 0.05f, 0)));
                    Hat(p, Vector3.up, "HatMo", 14, 3.2f, 2 * co, 6 * co, 3 * co, 5 * co, new Color(0.35f, 0.33f, 0.32f, 0.72f), new Color(0.5f, 0.5f, 0.5f, 0), -0.1f, 42, 0.5f, 2.618f, khoa: "Trung2", gio: 2.6f, xoay: 0.42f);
                    if (!It)
                    {   // tia lửa + mảnh gỗ văng
                        Hat(p, Vector3.up, "HatCong", 16, 0.62f, 16 * co, 42 * co, 0.2f * co, 0.36f * co, new Color(1, 0.9f, 0.5f, 1), new Color(1, 0.4f, 0.1f, 0), 1.6f, 68, 0.3f, 1, khoa: "Trung6", ve: Ve.KeoDai, keo: 0.042f);
                        Hat(p, Vector3.up, "HatMo", 10, 1.6f, 8 * co, 16 * co, 0.3f * co, 0.6f * co, new Color(0.36f, 0.24f, 0.14f, 1), new Color(0.3f, 0.2f, 0.12f, 0.6f), 2.6f, 42, 0.3f, 1, khoa: "Trung7", xoay: 6.8f);
                    }
                    break;
                case KieuTrung.NoManhNho:
                case KieuTrung.XuyenQua:
                    Hat(p, Vector3.up, "HatCong", 12, 0.3f, 4 * co, 10 * co, 1.2f * co, 2.2f * co, new Color(1, 0.75f, 0.3f, 1), new Color(1, 0.3f, 0.05f, 0), 0, 90, 0.3f, khoa: "Trung3");
                    Hat(p, Vector3.up, "HatMo", 6, 2.0f, 1 * co, 3 * co, 1.6f * co, 2.6f * co, new Color(0.42f, 0.4f, 0.38f, 0.56f), new Color(0.55f, 0.55f, 0.55f, 0), -0.08f, 42, 0.3f, 2.618f, khoa: "Trung8", gio: 2.6f);
                    break;
                case KieuTrung.NayDan:
                case KieuTrung.KhongXuyen:
                    Hat(p, Vector3.up, "HatCong", 16, 0.42f, 16 * co, 32 * co, 0.3f * co, 0.6f * co, new Color(1, 1, 0.7f, 1), new Color(1, 0.6f, 0.2f, 0), 1.6f, 68, 0.2f, khoa: "Trung4",
                        ve: It ? Ve.Thuong : Ve.KeoDai, keo: 0.042f);
                    Hat(p, Vector3.up, "HatCong", 2, 0.1f, 0, 1, 1.6f * co, 2.6f * co, new Color(1, 1, 0.86f, 1), new Color(1, 0.8f, 0.4f, 0), 0, 0, 0.05f, 1.3f, khoa: "Trung9");
                    break;
                case KieuTrung.Dao:
                    Hat(p, Vector3.up, "HatMo", 16, 2.0f, 4 * co, 10 * co, 2 * co, 4 * co, new Color(0.72f, 0.6f, 0.42f, 0.8f), new Color(0.8f, 0.7f, 0.55f, 0), 0.6f, 42, 0.5f, khoa: "Trung5", gio: 1.6f);
                    if (!It) Hat(p, Vector3.up, "HatMo", 10, 1.3f, 8 * co, 16 * co, 0.26f * co, 0.5f * co, new Color(0.5f, 0.44f, 0.36f, 1), new Color(0.5f, 0.44f, 0.36f, 0.5f), 2.6f, 42, 0.3f, 1, khoa: "Trung10", xoay: 6.8f);
                    break;
            }
        }

        public static void NoTo(Vector3 p, float L)
        {
            // cầu lửa → khói đen bốc cao trôi theo gió → tia lửa, mảnh vỡ → cột nước
            Hat(p, Vector3.up, "HatCong", 68, 0.68f, 10, 26, L * 0.1f, L * 0.2f, new Color(1, 0.85f, 0.4f, 1), new Color(1, 0.25f, 0.05f, 0), 0, 90, L * 0.1f, khoa: "NoTo1",
                mau: BaMau(new Color(1, 0.96f, 0.72f, 1), new Color(1, 0.5f, 0.12f, 0.92f), new Color(0.6f, 0.16f, 0.05f, 0)));
            Hat(p, Vector3.up, "HatMo", 26, 6.8f, 4, 10, L * 0.16f, L * 0.26f, new Color(0.25f, 0.24f, 0.24f, 0.82f), new Color(0.6f, 0.6f, 0.6f, 0), -0.05f, 26, L * 0.1f, 2.618f, null, 11, khoa: "NoTo2", gio: 2.6f, xoay: 0.26f);
            if (!It)
            {
                Hat(p, Vector3.up, "HatCong", 42, 1.3f, 26, 68, 0.26f, 0.42f, new Color(1, 0.86f, 0.5f, 1), new Color(1, 0.4f, 0.1f, 0), 1.6f, 68, L * 0.1f, 1, khoa: "NoTo3", ve: Ve.KeoDai, keo: 0.042f);
                Hat(p, Vector3.up, "HatMo", 26, 2.6f, 10, 26, L * 0.016f, L * 0.03f, new Color(0.3f, 0.2f, 0.12f, 1), new Color(0.26f, 0.18f, 0.1f, 0.6f), 2.6f, 62, L * 0.1f, 1, khoa: "NoTo4", xoay: 6.8f);
            }
            CotNuoc(p - Vector3.up * p.y, L / 26f * 1.6f);
        }

        /// <summary>Lửa cháy trên tàu (lặp, gắn vào tàu). Trả về hệ hạt lửa; khói (và tàn lửa) là con của nó.</summary>
        public static ParticleSystem TaoLua(Transform tau, Vector3 cucBo, float B)
        {
            var lua = Hat(cucBo, Vector3.up, "HatCong", 26, 0.8f, 3, 6, B * 0.16f, B * 0.3f, new Color(1, 0.62f, 0.15f, 1), new Color(1, 0.2f, 0.05f, 0), -0.2f, 16, B * 0.15f, 1.0f, tau, 0,
                mau: BaMau(new Color(1, 0.9f, 0.5f, 1), new Color(1, 0.5f, 0.1f, 0.9f), new Color(0.8f, 0.15f, 0.05f, 0)));
            var khoi = Hat(cucBo + Vector3.up * B * 0.3f, Vector3.up, "HatMo", 10, 4.2f, 4, 8, B * 0.3f, B * 0.5f, new Color(0.2f, 0.2f, 0.2f, 0.6f), new Color(0.5f, 0.5f, 0.5f, 0), -0.1f, 10, B * 0.1f, 2.618f, tau, 0, gio: 2.6f, xoay: 0.26f);
            khoi.transform.SetParent(lua.transform, true);
            if (!It)
            {
                var tan = Hat(cucBo, Vector3.up, "HatCong", 6, 2.6f, 4, 10, 0.16f, 0.26f, new Color(1, 0.7f, 0.3f, 1), new Color(1, 0.3f, 0.05f, 0), -0.16f, 26, B * 0.15f, 1, tau, 0, gio: 1.6f);
                tan.transform.SetParent(lua.transform, true);
            }
            return lua;
        }

        /// <summary>Gắn vệt bọt đuôi tàu + sóng mũi cho một con tàu (chỉ hình ảnh, gọi một lần sau khi dựng model).
        /// TheGioi tự gắn cho mọi tàu chưa có; phần di chuyển tàu có thể gọi trực tiếp thay cho TrailRenderer riêng.</summary>
        public static VetTau GanVetTau(Transform tau, float L, float B)
        {
            if (Application.isBatchMode || tau == null) return null;
            var v = tau.GetComponent<VetTau>();
            if (v == null) { v = tau.gameObject.AddComponent<VetTau>(); v.Cai(L, B); }
            return v;
        }
    }

    /// <summary>Vệt bọt sau đuôi tàu (TrailRenderer, vật liệu "VetTau": hai mép xoáy + lõi sủi, rã dần)
    /// và hai cánh sóng mũi chữ V (hạt bọt nằm ngang, vật liệu "BotHat"). Mạnh/yếu theo tốc độ thật của tàu.</summary>
    public class VetTau : MonoBehaviour
    {
        float L, B, tocDo;
        Vector3 truoc;
        TrailRenderer vet;
        ParticleSystem[] mui = new ParticleSystem[2];

        public void Cai(float l, float b)
        {
            L = l; B = b; truoc = transform.position;
            bool dt = Game.LaDienThoai;
            // vệt cũ (TrailRenderer tên "Vet" do ShipNet tạo) — tắt để không vẽ chồng
            var cu = transform.Find("Vet");
            if (cu != null && cu.TryGetComponent<TrailRenderer>(out var tr)) tr.enabled = false;

            var g = new GameObject("VetBot");
            g.transform.SetParent(transform, false);
            g.transform.localPosition = new Vector3(0, 0.42f, -L * 0.42f);
            g.transform.localRotation = Quaternion.Euler(90, 0, 0);       // mặt vệt nằm ngang trên nước
            vet = g.AddComponent<TrailRenderer>();
            vet.time = dt ? 6.8f : 11f; vet.minVertexDistance = dt ? 4.2f : 2.6f;
            vet.widthCurve = new AnimationCurve(new Keyframe(0, B * 0.786f), new Keyframe(0.236f, B * 1.618f), new Keyframe(1, B * 3.2f));
            vet.colorGradient = HieuUng.DoiMau(new Color(1, 1, 1, 0.86f), new Color(1, 1, 1, 0));
            vet.textureMode = LineTextureMode.Stretch;
            vet.alignment = LineAlignment.TransformZ;
            vet.numCapVertices = 0;
            vet.sharedMaterial = HieuUng.VatLieu("VetTau");
            vet.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            vet.receiveShadows = false;
            vet.emitting = false;

            for (int i = 0; i < 2; i++)
            {
                float ben = i == 0 ? -1 : 1;
                var m = new GameObject("SongMui" + i);
                m.transform.SetParent(transform, false);
                m.transform.localPosition = new Vector3(ben * B * 0.36f, 0.36f, L * 0.42f);
                m.transform.localRotation = Quaternion.LookRotation(new Vector3(ben, 0, -0.382f));   // tỏa ra ngoài, hơi lùi
                var ps = m.AddComponent<ParticleSystem>();
                ps.Stop(true, ParticleSystemStopBehavior.StopEmittingAndClear);
                var mn = ps.main;
                mn.loop = true; mn.duration = 1;
                mn.startLifetime = new ParticleSystem.MinMaxCurve(2.6f, 4.2f);
                mn.startSpeed = new ParticleSystem.MinMaxCurve(2.6f, 4.2f);
                mn.startSize = new ParticleSystem.MinMaxCurve(B * 0.26f, B * 0.42f);
                mn.startRotation = new ParticleSystem.MinMaxCurve(0, Mathf.PI * 2);
                mn.startColor = new Color(1, 1, 1, 0.8f);
                mn.simulationSpace = ParticleSystemSimulationSpace.World;
                mn.maxParticles = dt ? 26 : 68;
                var em = ps.emission; em.rateOverTime = 0; em.rateOverDistance = dt ? 0.26f : 0.62f;
                var sh = ps.shape; sh.shapeType = ParticleSystemShapeType.Cone; sh.angle = 10; sh.radius = B * 0.1f;
                var col = ps.colorOverLifetime; col.enabled = true; col.color = HieuUng.DoiMau(new Color(1, 1, 1, 0.9f), new Color(1, 1, 1, 0));
                var sz = ps.sizeOverLifetime; sz.enabled = true; sz.size = new ParticleSystem.MinMaxCurve(1, AnimationCurve.Linear(0, 0.618f, 1, 2.618f));
                var lv = ps.limitVelocityOverLifetime; lv.enabled = true; lv.dampen = 0.1f; lv.limit = 1.6f;
                var r = m.GetComponent<ParticleSystemRenderer>();
                r.renderMode = ParticleSystemRenderMode.HorizontalBillboard;
                r.sharedMaterial = HieuUng.VatLieu("BotHat");
                r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
                r.receiveShadows = false;
                ps.Play();
                mui[i] = ps;
            }
        }

        void LateUpdate()
        {
            float dt = Mathf.Max(Time.deltaTime, 1e-4f);
            Vector3 p = transform.position;
            float v = new Vector2(p.x - truoc.x, p.z - truoc.z).magnitude / dt;
            truoc = p;
            if (v > 26) v = tocDo;                       // nhảy vị trí (dịch chuyển/đồng bộ lại) → bỏ qua
            tocDo = Mathf.Lerp(tocDo, v, dt * 2.6f);
            bool chay = tocDo > 1.0f;                   // tàu chìm thì dừng lại → vệt tự tắt
            if (vet != null)
            {
                vet.emitting = chay;
                vet.startColor = new Color(1, 1, 1, Mathf.Clamp01(tocDo / 10f) * 0.86f);
            }
            foreach (var ps in mui)
            {
                if (ps == null) continue;
                var em = ps.emission; em.enabled = chay && tocDo > 2.6f;
                var mn = ps.main; mn.startColor = new Color(1, 1, 1, Mathf.Clamp01(tocDo / 13f));
            }
        }
    }

    /// <summary>Âm thanh tổng hợp bằng mã (không cần file): pháo, nước, trúng, nảy, nổ, sóng biển.</summary>
    public static class AmThanh
    {
        static readonly Dictionary<string, AudioClip> clips = new();
        public static float AmLuong = 0.8f;

        static AudioClip Tao(string ten, float giay, System.Func<float, System.Random, float> f, bool lap = false)
        {
            int sr = 44100, n = (int)(giay * sr);
            var d = new float[n]; var rnd = new System.Random(ten.GetHashCode());
            float lp = 0;
            for (int i = 0; i < n; i++) d[i] = f(i / (float)sr, rnd);
            // lọc thông thấp một cực cho êm
            float a = ten == "nay" ? 1f : 0.18f;
            for (int i = 0; i < n; i++) { lp += a * (d[i] - lp); d[i] = lp; }
            float max = 0.001f; foreach (var x in d) max = Mathf.Max(max, Mathf.Abs(x));
            for (int i = 0; i < n; i++) d[i] = d[i] / max * 0.89f;
            if (lap) { int m = sr / 10; for (int i = 0; i < m; i++) { float w = i / (float)m; d[i] = d[i] * w + d[n - m + i] * (1 - w); } }
            var c = AudioClip.Create(ten, n, 1, sr, false);
            c.SetData(d, 0);
            return c;
        }

        static float Nhieu(System.Random r) => (float)(r.NextDouble() * 2 - 1);

        public static AudioClip Lay(string ten)
        {
            if (clips.TryGetValue(ten, out var c)) return c;
            c = ten switch
            {
                "ban" => Tao(ten, 1.6f, (t, r) => Nhieu(r) * Mathf.Exp(-t * 5) + Mathf.Sin(2 * Mathf.PI * 46 * t) * Mathf.Exp(-t * 3.2f) * 1.6f),
                "nuoc" => Tao(ten, 1.2f, (t, r) => Nhieu(r) * Mathf.Exp(-t * 2.6f) * (1 - Mathf.Exp(-t * 42))),
                "trung" => Tao(ten, 0.9f, (t, r) => Nhieu(r) * Mathf.Exp(-t * 7) + (Mathf.Sin(2 * Mathf.PI * 260 * t) + 0.6f * Mathf.Sin(2 * Mathf.PI * 680 * t)) * Mathf.Exp(-t * 5) * 0.6f),
                "nay" => Tao(ten, 0.5f, (t, r) => Mathf.Sin(2 * Mathf.PI * (1100 - 600 * t) * t) * Mathf.Exp(-t * 6) * 0.6f + Nhieu(r) * Mathf.Exp(-t * 26) * 0.3f),
                "no" => Tao(ten, 2.6f, (t, r) => Nhieu(r) * Mathf.Exp(-t * 1.6f) + Mathf.Sin(2 * Mathf.PI * 32 * t) * Mathf.Exp(-t * 1.2f)),
                "song" => Tao(ten, 6.8f, (t, r) => Nhieu(r) * (0.5f + 0.5f * Mathf.Sin(2 * Mathf.PI * t / 3.4f)) * 0.5f, true),
                _ => null
            };
            clips[ten] = c;
            return c;
        }

        // 16 nguồn phát dùng xoay vòng (không tạo/xóa GameObject mỗi tiếng nổ)
        static AudioSource[] nguon;
        static int luot;
        static readonly Dictionary<string, float> lanCuoi = new();

        public static void Phat(string ten, Vector3 p, float co)
        {
            if (Application.isBatchMode) return;
            var c = Lay(ten);
            if (c == null) return;
            // cùng một tiếng trong 40 ms thì gộp (loạt pháo nhiều nòng)
            if (lanCuoi.TryGetValue(ten, out float t) && Time.unscaledTime - t < 0.04f) return;
            lanCuoi[ten] = Time.unscaledTime;
            if (nguon == null || nguon[0] == null)
            {
                var goc = new GameObject("AmThanh");
                Object.DontDestroyOnLoad(goc);
                nguon = new AudioSource[16];
                for (int i = 0; i < nguon.Length; i++)
                {
                    var g = new GameObject("Nguon" + i); g.transform.SetParent(goc.transform);
                    var a = g.AddComponent<AudioSource>();
                    a.playOnAwake = false; a.spatialBlend = 0.86f; a.maxDistance = 2618;
                    a.rolloffMode = AudioRolloffMode.Logarithmic; a.dopplerLevel = 0;
                    nguon[i] = a;
                }
            }
            var s = nguon[luot = (luot + 1) % nguon.Length];
            s.transform.position = p;
            s.clip = c; s.volume = AmLuong * Mathf.Clamp(0.5f + co * 0.3f, 0.3f, 1);
            s.pitch = Random.Range(0.92f, 1.08f) / Mathf.Sqrt(Mathf.Max(co, 0.3f));
            s.minDistance = 42 * co;
            s.Play();
        }
    }
}
