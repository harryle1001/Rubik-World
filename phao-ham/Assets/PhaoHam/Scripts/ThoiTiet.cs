using Unity.Collections;
using Unity.Netcode;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace PhaoHam
{
    /// <summary>Thời tiết & giờ trong ngày — CHỈ hình ảnh. Máy chủ chọn một hạt giống mỗi trận (khi trận về đếm ngược)
    /// và gửi cho mọi máy khách bằng named message "PH_ThoiTiet" (máy vào muộn được gửi khi kết nối).
    /// Từ hạt giống mọi máy suy ra cùng: kiểu trời (nắng trưa / hoàng hôn / nhiều mây / mưa nhẹ), hướng nắng, hướng gió.
    /// Áp vào: đèn chính, ánh trời (ambient), sương, bầu trời, biến toàn cục của shader, mưa; chuyển mượt 2,6 s.
    /// Kèm theo: độ sâu trường ảnh khi dùng ống nhòm (PC), hậu kỳ nhẹ cho điện thoại.</summary>
    public class ThoiTiet : MonoBehaviour
    {
        public static ThoiTiet I;
        public enum Kieu : byte { NangTrua, HoangHon, NhieuMay, MuaNhe }
        public static Kieu KieuHienTai { get; private set; } = Kieu.NangTrua;
        /// <summary>Hướng gió trên mặt biển (xz, độ dài = độ mạnh) — khói, hạt, cờ có thể dùng.</summary>
        public static Vector3 Gio { get; private set; } = new Vector3(0.8f, 0, 0.6f);

        const string TenTin = "PH_ThoiTiet";
        int hatGiong;                // 0 = mặc định (nắng trưa, chưa có trận)
        byte trangThaiTruoc = 255;

        struct CaiDat
        {
            public float cao, phuongVi, cuongDo, bongDo, gio, mua, may, sangMatTroi, suong0, suong1;
            public Color matTroi, troiDinh, troiChan, tint, mauMay, ambTroi, ambXichDao, ambDat, suong;

            public static CaiDat Tron(CaiDat a, CaiDat b, float t)
            {
                return new CaiDat
                {
                    cao = Mathf.Lerp(a.cao, b.cao, t), phuongVi = Mathf.LerpAngle(a.phuongVi, b.phuongVi, t),
                    cuongDo = Mathf.Lerp(a.cuongDo, b.cuongDo, t), bongDo = Mathf.Lerp(a.bongDo, b.bongDo, t),
                    gio = Mathf.Lerp(a.gio, b.gio, t), mua = Mathf.Lerp(a.mua, b.mua, t), may = Mathf.Lerp(a.may, b.may, t),
                    sangMatTroi = Mathf.Lerp(a.sangMatTroi, b.sangMatTroi, t),
                    suong0 = Mathf.Lerp(a.suong0, b.suong0, t), suong1 = Mathf.Lerp(a.suong1, b.suong1, t),
                    matTroi = Color.Lerp(a.matTroi, b.matTroi, t), troiDinh = Color.Lerp(a.troiDinh, b.troiDinh, t),
                    troiChan = Color.Lerp(a.troiChan, b.troiChan, t), tint = Color.Lerp(a.tint, b.tint, t),
                    mauMay = Color.Lerp(a.mauMay, b.mauMay, t), ambTroi = Color.Lerp(a.ambTroi, b.ambTroi, t),
                    ambXichDao = Color.Lerp(a.ambXichDao, b.ambXichDao, t), ambDat = Color.Lerp(a.ambDat, b.ambDat, t),
                    suong = Color.Lerp(a.suong, b.suong, t),
                };
            }
        }

        // Bốn kiểu trời — số theo φ. Màu khai báo sRGB.
        static CaiDat Mau(Kieu k) => k switch
        {
            Kieu.HoangHon => new CaiDat
            {
                cao = 10, phuongVi = -26, cuongDo = 1.3f, bongDo = 0.86f, gio = 0.786f, mua = 0, may = 0.26f, sangMatTroi = 1.618f,
                suong0 = 1300, suong1 = 4000,
                matTroi = new Color(1f, 0.62f, 0.36f), troiDinh = new Color(0.24f, 0.30f, 0.62f), troiChan = new Color(1f, 0.62f, 0.38f),
                tint = new Color(1f, 1f, 1f, 0.16f), mauMay = new Color(1f, 0.72f, 0.56f),
                ambTroi = new Color(0.62f, 0.58f, 0.78f), ambXichDao = new Color(0.9f, 0.62f, 0.48f), ambDat = new Color(0.3f, 0.26f, 0.3f),
                suong = new Color(0.96f, 0.70f, 0.52f),
            },
            Kieu.NhieuMay => new CaiDat
            {
                cao = 42, phuongVi = -26, cuongDo = 0.86f, bongDo = 0.618f, gio = 1.3f, mua = 0, may = 0.62f, sangMatTroi = 0.382f,
                suong0 = 1100, suong1 = 3600,
                matTroi = new Color(0.92f, 0.92f, 0.9f), troiDinh = new Color(0.46f, 0.54f, 0.66f), troiChan = new Color(0.78f, 0.82f, 0.86f),
                tint = new Color(0.86f, 0.9f, 0.94f, 0.26f), mauMay = new Color(0.9f, 0.92f, 0.95f),
                ambTroi = new Color(0.7f, 0.76f, 0.84f), ambXichDao = new Color(0.68f, 0.72f, 0.76f), ambDat = new Color(0.4f, 0.42f, 0.44f),
                suong = new Color(0.76f, 0.8f, 0.84f),
            },
            Kieu.MuaNhe => new CaiDat
            {
                cao = 38, phuongVi = -26, cuongDo = 0.55f, bongDo = 0.382f, gio = 1.618f, mua = 1, may = 0.86f, sangMatTroi = 0.1f,
                suong0 = 900, suong1 = 3200,
                matTroi = new Color(0.78f, 0.82f, 0.9f), troiDinh = new Color(0.36f, 0.40f, 0.46f), troiChan = new Color(0.62f, 0.66f, 0.7f),
                tint = new Color(0.86f, 0.9f, 0.94f, 0.26f), mauMay = new Color(0.62f, 0.65f, 0.7f),
                ambTroi = new Color(0.56f, 0.6f, 0.66f), ambXichDao = new Color(0.52f, 0.56f, 0.6f), ambDat = new Color(0.3f, 0.32f, 0.34f),
                suong = new Color(0.6f, 0.64f, 0.68f),
            },
            _ => new CaiDat
            {
                cao = 52, phuongVi = -26, cuongDo = 1.618f, bongDo = 1, gio = 1, mua = 0, may = 0.16f, sangMatTroi = 1,
                suong0 = 1618, suong1 = 4236,
                matTroi = new Color(1f, 0.96f, 0.88f), troiDinh = new Color(0.16f, 0.42f, 0.86f), troiChan = new Color(0.72f, 0.88f, 0.98f),
                tint = new Color(1, 1, 1, 0), mauMay = new Color(1f, 1f, 1f),
                ambTroi = new Color(0.72f, 0.84f, 0.98f), ambXichDao = new Color(0.68f, 0.80f, 0.86f), ambDat = new Color(0.38f, 0.46f, 0.5f),
                suong = new Color(0.78f, 0.9f, 0.98f),
            },
        };

        // Ảnh trời Flow theo kiểu (Resources/Troi, 2:1, chân trời giữa ảnh) + vị trí u của mặt trời vẽ sẵn trong ảnh
        // (-1 = ảnh không có mặt trời). Nhiều mây dùng lại ảnh trưa, nhuộm bằng tint.
        static string TenAnh(Kieu k) => k switch { Kieu.HoangHon => "troi-hoang-hon", Kieu.MuaNhe => "troi-bao", _ => "troi-trua" };
        static float USon(Kieu k) => k switch { Kieu.HoangHon => 0.56f, Kieu.MuaNhe => -1, _ => 0.57f };
        static readonly System.Collections.Generic.Dictionary<Kieu, Texture2D> anhTroi = new();
        static Texture2D Anh(Kieu k)
        {
            if (!anhTroi.TryGetValue(k, out var t)) anhTroi[k] = t = Resources.Load<Texture2D>("Troi/" + TenAnh(k));
            return t;
        }
        Kieu kieuTu = Kieu.NangTrua, kieuDen = Kieu.NangTrua;

        CaiDat hien, tu, den;
        float tron = 1;               // 0 → 1 trong 2,6 s
        Vector2 huongGio = new(0.8f, 0.6f), huongGioTu, huongGioDen;
        Light den0;
        Material troi;
        ParticleSystem mua;
        Volume volNhom; DepthOfField dof; float tieuCu = 800;
        float henCapNhatMoiTruong = -1;

        public void Cai()
        {
            I = this;
            hien = tu = den = Mau(Kieu.NangTrua);
            huongGioTu = huongGioDen = huongGio;
            var nm = NetworkManager.Singleton;
            if (nm != null)
            {
                nm.OnClientStarted += DangKyTin;
                nm.OnClientConnectedCallback += KhiKetNoi;
            }
            if (Application.isBatchMode) return;
            den0 = RenderSettings.sun != null ? RenderSettings.sun : FindFirstObjectByType<Light>();
            if (den0 != null) RenderSettings.sun = den0;
            troi = HieuUng.VatLieu("BauTroi");
            if (troi != null)
            {
                RenderSettings.skybox = troi;
                if (troi.HasProperty("_PH_TexTroi")) Shader.SetGlobalTexture("_PH_TexTroi", troi.GetTexture("_PH_TexTroi"));
                else if (troi.HasProperty("_MainTex")) Shader.SetGlobalTexture("_PH_TexTroi", troi.GetTexture("_MainTex"));
            }
            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.Linear;
            RenderSettings.ambientMode = AmbientMode.Trilight;
            RenderSettings.defaultReflectionMode = DefaultReflectionMode.Skybox;
            TaoMua();
            CaiHauKy();
            ApDung(hien, huongGio);
            henCapNhatMoiTruong = 0.5f;
            if (EpKieu >= 0) DatHatGiong(1618);   // thử/chụp (-thoitiet N): áp kiểu trời ngay cả ngoài trận
        }

        void OnDestroy()
        {
            var nm = NetworkManager.Singleton;
            if (nm != null) { nm.OnClientStarted -= DangKyTin; nm.OnClientConnectedCallback -= KhiKetNoi; }
        }

        // ───────────── mạng: máy chủ chọn, máy khách nhận

        void DangKyTin()
        {
            var nm = NetworkManager.Singleton;
            if (nm == null || nm.CustomMessagingManager == null) return;
            nm.CustomMessagingManager.RegisterNamedMessageHandler(TenTin, (ulong _, FastBufferReader r) =>
            {
                r.ReadValueSafe(out int s);
                DatHatGiong(s);
            });
        }

        void KhiKetNoi(ulong id)
        {
            var nm = NetworkManager.Singleton;
            if (nm == null || !nm.IsServer || id == NetworkManager.ServerClientId || id == nm.LocalClientId) return;
            if (hatGiong != 0) Gui(id);
        }

        void Gui(ulong id)
        {
            var nm = NetworkManager.Singleton;
            if (nm == null || nm.CustomMessagingManager == null) return;
            using (var w = new FastBufferWriter(sizeof(int), Allocator.Temp))
            {
                w.WriteValueSafe(hatGiong);
                nm.CustomMessagingManager.SendNamedMessage(TenTin, id, w, NetworkDelivery.Reliable);
            }
        }

        /// <summary>Máy chủ: chọn hạt giống mới và phát cho mọi máy khách.</summary>
        void ChonMoi()
        {
            var nm = NetworkManager.Singleton;
            int s = new System.Random(System.Environment.TickCount ^ GetHashCode()).Next(1, int.MaxValue);
            DatHatGiong(s);
            foreach (var id in nm.ConnectedClientsIds)
                if (id != nm.LocalClientId) Gui(id);
        }

        static int epKieu = -2;   // -2: chưa đọc dòng lệnh · -1: không ép
        /// <summary>Tham số dòng lệnh <c>-thoitiet N</c> (chỉ để thử/chụp ảnh): ép kiểu trời trên máy này.</summary>
        static int EpKieu
        {
            get
            {
                if (epKieu != -2) return epKieu;
                epKieu = -1;
                var a = System.Environment.GetCommandLineArgs();
                for (int i = 0; i + 1 < a.Length; i++)
                    if (a[i] == "-thoitiet" && int.TryParse(a[i + 1], out int k)) epKieu = Mathf.Clamp(k, 0, 3);
                return epKieu;
            }
        }

        void DatHatGiong(int s)
        {
            if (s == hatGiong) return;
            hatGiong = s;
            var r = new System.Random(s);
            double x = r.NextDouble();
            Kieu k = x < 0.382 ? Kieu.NangTrua : x < 0.618 ? Kieu.HoangHon : x < 0.854 ? Kieu.NhieuMay : Kieu.MuaNhe;   // 38/24/24/15 %
            if (EpKieu >= 0) k = (Kieu)EpKieu;   // thử nghiệm: -thoitiet 0..3 (0 nắng trưa · 1 hoàng hôn · 2 nhiều mây · 3 mưa nhẹ)
            var c = Mau(k);
            c.phuongVi += (float)(r.NextDouble() * 2 - 1) * 68;
            c.cao += (float)(r.NextDouble() * 2 - 1) * (k == Kieu.HoangHon ? 2.6f : 6.8f);
            float g = (float)(r.NextDouble() * Mathf.PI * 2);
            KieuHienTai = k;
            Debug.Log($"[PH] thời tiết: {k} (hạt giống {s})");
            if (Application.isBatchMode) return;
            kieuTu = tron >= 0.5f ? kieuDen : kieuTu; kieuDen = k;
            tu = hien; den = c; tron = 0;
            huongGioTu = huongGio; huongGioDen = new Vector2(Mathf.Cos(g), Mathf.Sin(g));
        }

        // ───────────── mỗi khung

        void Update()
        {
            var nm = NetworkManager.Singleton;
            if (nm != null && nm.IsServer)
            {
                byte tt = TranDau.I != null ? TranDau.I.trangThai.Value : (byte)255;
                if (TranDau.I != null && tt == 0 && trangThaiTruoc != 0) ChonMoi();   // trận mới (vòng đếm ngược)
                trangThaiTruoc = tt;
            }
            else trangThaiTruoc = 255;
            if (Application.isBatchMode) return;

            if (tron < 1)
            {
                tron = Mathf.Min(1, tron + Time.deltaTime / 2.618f);
                float e = tron * tron * (3 - 2 * tron);
                hien = CaiDat.Tron(tu, den, e);
                var v = Vector3.Slerp(new Vector3(huongGioTu.x, 0, huongGioTu.y), new Vector3(huongGioDen.x, 0, huongGioDen.y), e);
                if (v.sqrMagnitude > 1e-6f) huongGio = new Vector2(v.x, v.z).normalized;
                ApDung(hien, huongGio);
                if (tron >= 1) henCapNhatMoiTruong = 0.1f;
            }
            if (henCapNhatMoiTruong > 0 && (henCapNhatMoiTruong -= Time.deltaTime) <= 0) DynamicGI.UpdateEnvironment();
            CapNhatMua();
            CapNhatNhom();
        }

        void ApDung(CaiDat c, Vector2 gio)
        {
            if (den0 != null)
            {
                den0.transform.rotation = Quaternion.Euler(c.cao, c.phuongVi, 0);
                den0.color = c.matTroi; den0.intensity = c.cuongDo;
                den0.shadows = LightShadows.Soft; den0.shadowStrength = c.bongDo;
            }
            RenderSettings.ambientSkyColor = c.ambTroi;
            RenderSettings.ambientEquatorColor = c.ambXichDao;
            RenderSettings.ambientGroundColor = c.ambDat;
            RenderSettings.fogColor = c.suong;
            RenderSettings.fogStartDistance = c.suong0; RenderSettings.fogEndDistance = c.suong1;

            Vector3 toiMatTroi = den0 != null ? -den0.transform.forward : Quaternion.Euler(c.cao, c.phuongVi, 0) * Vector3.back;
            Shader.SetGlobalVector("_PH_Gio", new Vector4(gio.x, gio.y, c.gio, 0));
            Shader.SetGlobalFloat("_PH_Mua", c.mua);
            Shader.SetGlobalFloat("_PH_May", c.may);
            Shader.SetGlobalVector("_PH_MatTroi", new Vector4(toiMatTroi.x, toiMatTroi.y, toiMatTroi.z, c.sangMatTroi));
            Shader.SetGlobalColor("_PH_MauMatTroi", c.matTroi * Mathf.Min(c.cuongDo, 1.3f));
            Shader.SetGlobalColor("_PH_TroiDinh", c.troiDinh);
            Shader.SetGlobalColor("_PH_TroiChan", c.troiChan);
            // tint: rgb nhân ảnh trời (chuyển tuyến tính như màu), a giữ nguyên làm hệ số trộn
            var tl = c.tint.linear;
            Shader.SetGlobalVector("_PH_TroiTint", new Vector4(tl.r, tl.g, tl.b, c.tint.a));
            Shader.SetGlobalColor("_PH_MauMay", c.mauMay);
            DatAnhTroi(toiMatTroi);
            Gio = new Vector3(gio.x, 0, gio.y) * c.gio;
        }

        /// <summary>Hai ảnh trời Flow (kiểu cũ → kiểu mới) trộn theo tiến độ chuyển; xoay mỗi ảnh để mặt trời vẽ trùng hướng đèn.</summary>
        void DatAnhTroi(Vector3 toiMatTroi)
        {
            Texture2D a = Anh(kieuTu), b = Anh(kieuDen);
            if (a == null && b == null) return;   // thiếu ảnh mới → giữ ảnh trong vật liệu BauTroi
            if (a == null) a = b; if (b == null) b = a;
            float uDen = 0.5f - Mathf.Atan2(toiMatTroi.z, toiMatTroi.x) / (2 * Mathf.PI);   // giống PH_UVTroi
            float Lech(Kieu k) => USon(k) < 0 ? 0 : USon(k) - uDen;
            float t = kieuTu == kieuDen ? 0 : tron * tron * (3 - 2 * tron);
            Shader.SetGlobalTexture("_PH_TexTroi", a);
            if (troi != null && troi.HasProperty("_PH_TexTroi")) troi.SetTexture("_PH_TexTroi", a);   // vật liệu skybox có thuộc tính riêng → đè biến toàn cục
            Shader.SetGlobalTexture("_PH_TexTroi2", b);
            Shader.SetGlobalVector("_PH_TroiPha", new Vector4(Lech(kieuTu), Lech(kieuDen), t, 0));
        }

        // ───────────── mưa: một hệ hạt bám theo camera

        void TaoMua()
        {
            var g = new GameObject("Mua");
            g.transform.SetParent(transform, false);
            mua = g.AddComponent<ParticleSystem>();
            mua.Stop(true, ParticleSystemStopBehavior.StopEmittingAndClear);
            bool dt = Game.LaDienThoai;
            var mn = mua.main;
            mn.loop = true; mn.duration = 1;
            mn.startLifetime = 1.0f; mn.startSpeed = 42; mn.startSize = new ParticleSystem.MinMaxCurve(0.042f, 0.068f);
            mn.startColor = new Color(0.86f, 0.9f, 0.96f, 0.42f);
            mn.simulationSpace = ParticleSystemSimulationSpace.World;
            mn.maxParticles = dt ? 680 : 2618;
            var em = mua.emission; em.rateOverTime = 0;
            var sh = mua.shape;
            sh.shapeType = ParticleSystemShapeType.Box; sh.scale = dt ? new Vector3(68, 68, 1) : new Vector3(110, 110, 1);   // hộp nằm ngang (trục z = hướng rơi)
            g.transform.rotation = Quaternion.Euler(90, 0, 0);   // phát xuống dưới
            var r = g.GetComponent<ParticleSystemRenderer>();
            r.renderMode = ParticleSystemRenderMode.Stretch; r.velocityScale = 0.026f; r.lengthScale = 1;
            r.sharedMaterial = HieuUng.VatLieu("Mua");
            r.shadowCastingMode = ShadowCastingMode.Off; r.receiveShadows = false;
            mua.Play();
        }

        void CapNhatMua()
        {
            if (mua == null) return;
            var cam = Camera.main;
            if (cam != null)
            {   // khối mưa đặt trước mặt camera, cao 26 m; nghiêng theo gió
                var p = cam.transform.position + Vector3.ProjectOnPlane(cam.transform.forward, Vector3.up).normalized * 26;
                mua.transform.SetPositionAndRotation(new Vector3(p.x, cam.transform.position.y + 26, p.z),
                    Quaternion.LookRotation(Vector3.down * 42 + Gio * 4.2f));
            }
            var em = mua.emission;
            em.rateOverTime = hien.mua * (Game.LaDienThoai ? 420 : 1618);
        }

        // ───────────── hậu kỳ theo nền tảng + ống nhòm

        void CaiHauKy()
        {
            var cam = Camera.main;
            var ucd = cam != null ? cam.GetUniversalAdditionalCameraData() : null;
            if (Game.LaDienThoai)
            {
                // điện thoại: khử răng cưa FXAA (rẻ), tắt bloom chất lượng cao / vignette, không DoF
                if (ucd != null) ucd.antialiasing = AntialiasingMode.FastApproximateAntialiasing;
                foreach (var v in FindObjectsByType<Volume>(FindObjectsSortMode.None))
                {
                    if (!v.isGlobal || v.sharedProfile == null) continue;
                    var p = v.profile;   // bản sao lúc chạy, không sửa asset
                    if (p.TryGet<Bloom>(out var b)) { b.highQualityFiltering.Override(false); b.intensity.Override(0.26f); }
                    if (p.TryGet<Vignette>(out var vg)) vg.active = false;
                }
                Texture.SetGlobalAnisotropicFilteringLimits(1, 4);
                QualitySettings.lodBias = 0.786f;
                return;
            }
            if (ucd != null) { ucd.antialiasing = AntialiasingMode.SubpixelMorphologicalAntiAliasing; ucd.antialiasingQuality = AntialiasingQuality.High; }
            Texture.SetGlobalAnisotropicFilteringLimits(8, 16);
            // ống nhòm: Volume riêng, trọng số 0 → 1 khi bật nhòm; tiêu điểm = điểm đang nhìn
            var g = new GameObject("HauKyNhom");
            g.transform.SetParent(transform, false);
            volNhom = g.AddComponent<Volume>();
            volNhom.isGlobal = true; volNhom.priority = 10; volNhom.weight = 0;
            var prof = ScriptableObject.CreateInstance<VolumeProfile>();
            dof = prof.Add<DepthOfField>(true);
            dof.mode.Override(DepthOfFieldMode.Bokeh);
            dof.focusDistance.Override(tieuCu);
            dof.focalLength.Override(178);
            dof.aperture.Override(4.2f);
            dof.bladeCount.Override(6);
            volNhom.sharedProfile = prof;
            volNhom.enabled = false;
        }

        void CapNhatNhom()
        {
            if (volNhom == null) return;
            bool nhom = DieuKhien.I != null && DieuKhien.I.ongNhom;
            volNhom.weight = Mathf.MoveTowards(volNhom.weight, nhom ? 1 : 0, Time.deltaTime / 0.262f);
            volNhom.enabled = volNhom.weight > 0.001f;
            if (!volNhom.enabled) return;
            var cam = Camera.main;
            if (cam == null) return;
            float d = 1618;
            var tia = new Ray(cam.transform.position, cam.transform.forward);
            if (Physics.Raycast(tia, out var hit, 4236, ~0, QueryTriggerInteraction.Ignore)) d = hit.distance;
            else if (tia.direction.y < -0.001f) d = Mathf.Min(4236, tia.origin.y / -tia.direction.y);
            tieuCu = Mathf.Lerp(tieuCu, d, Time.deltaTime * 6.8f);
            dof.focusDistance.Override(tieuCu);
        }
    }
}
