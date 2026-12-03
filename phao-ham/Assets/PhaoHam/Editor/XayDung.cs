using System.IO;
using Unity.Netcode;
using Unity.Netcode.Components;
using Unity.Netcode.Transports.UTP;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace PhaoHam
{
    /// <summary>Dựng toàn bộ dự án bằng mã rồi build bản Windows.
    /// Unity.exe -batchmode -quit -projectPath ... -executeMethod PhaoHam.XayDung.ChayHet</summary>
    public static class XayDung
    {
        const string ThuMucVL = "Assets/PhaoHam/VatLieu";
        const string Canh = "Assets/PhaoHam/Main.unity";

        [MenuItem("Pháo Hạm/Dựng lại tất cả + build")]
        public static void ChayHet() { ChiDung(); Build(); }

        [MenuItem("Pháo Hạm/Dựng lại (không build)")]
        public static void ChiDung()
        {
            Directory.CreateDirectory(ThuMucVL + "/Tau");
            Directory.CreateDirectory("Assets/Resources/VatLieu");
            Directory.CreateDirectory("Assets/Resources/Mang");
            AssetDatabase.Refresh();
            CaiURP();
            VatLieuTau();
            VatLieuHieuUng();
            Prefab();
            XayDungSinhVat.Dung();   // phiên Sinh vật biển (Editor/XayDungSinhVat.cs)
            TaiNguyenNgoai.Chay();   // gói Asset Store (nếu máy có): đổi URP + danh mục cho TrangTriNgoai
            DungCanh();
            CaiPlayer();
            AssetDatabase.SaveAssets();
            Debug.Log("[PH] XAYDUNG OK");
        }

        static Material TaoHoacLay(string duongDan, Shader sh)
        {
            var m = AssetDatabase.LoadAssetAtPath<Material>(duongDan);
            if (m == null) { m = new Material(sh); AssetDatabase.CreateAsset(m, duongDan); }
            else m.shader = sh;
            return m;
        }

        // màu khai báo sRGB (giống tau.py)
        static readonly (string ten, Color mau, float nham, float kimLoai, bool haiMat)[] VLTau =
        {
            ("Mat_Wood_Hull", new Color(0.46f, 0.27f, 0.15f), 0.6f, 0, false), ("Mat_White_Trim", new Color(0.97f, 0.95f, 0.90f), 0.4f, 0, false),
            ("Mat_Deck", new Color(0.86f, 0.68f, 0.44f), 0.7f, 0, false), ("Mat_Waterline", new Color(0.10f, 0.09f, 0.09f), 0.5f, 0, false),
            ("Mat_Hull_Bottom", new Color(0.30f, 0.17f, 0.10f), 0.7f, 0, false), ("Mat_Sail_Main", new Color(0.99f, 0.95f, 0.84f), 0.85f, 0, true),
            ("Mat_Team_Stripe", new Color(0.20f, 0.55f, 0.95f), 0.8f, 0, true), ("Mat_Team_Flag", new Color(0.20f, 0.55f, 0.95f), 0.8f, 0, true),
            ("Mat_Metal_Bronze", new Color(0.80f, 0.55f, 0.22f), 0.35f, 0.8f, false), ("Mat_Black_Iron", new Color(0.11f, 0.11f, 0.13f), 0.4f, 0.3f, false),
            ("Mat_Foliage", new Color(0.30f, 0.66f, 0.26f), 0.8f, 0, false), ("Mat_Fruit", new Color(1.00f, 0.55f, 0.10f), 0.5f, 0, false),
            ("Mat_Glass", new Color(0.55f, 0.85f, 0.98f), 0.1f, 0, false), ("Mat_Eye_White", Color.white, 0.2f, 0, false),
            ("Mat_Eye_Black", new Color(0.05f, 0.05f, 0.06f), 0.2f, 0, false), ("Mat_Rope", new Color(0.78f, 0.66f, 0.44f), 0.9f, 0, false),
            ("Mat_Cabin_KhuTruc", new Color(0.98f, 0.56f, 0.24f), 0.6f, 0, false), ("Mat_Cabin_TuanDuong", new Color(0.95f, 0.46f, 0.36f), 0.6f, 0, false),
            ("Mat_Cabin_ThietGiap", new Color(0.92f, 0.68f, 0.22f), 0.6f, 0, false),
            ("Mat_Figurehead_KhuTruc", new Color(0.36f, 0.70f, 0.95f), 0.4f, 0, false), ("Mat_Figurehead_TuanDuong", new Color(0.98f, 0.64f, 0.72f), 0.4f, 0, false),
            ("Mat_Figurehead_ThietGiap", new Color(0.42f, 0.78f, 0.38f), 0.4f, 0, false),
        };

        static void VatLieuTau()
        {
            var lit = GraphicsSettings.currentRenderPipeline.defaultMaterial.shader;
            foreach (var v in VLTau)
            {
                var m = TaoHoacLay($"{ThuMucVL}/Tau/{v.ten}.mat", lit);
                m.SetColor("_BaseColor", v.mau);
                m.SetFloat("_Smoothness", 1 - v.nham);
                m.SetFloat("_Metallic", v.kimLoai);
                m.SetFloat("_Cull", v.haiMat ? 0 : 2);
                m.doubleSidedGI = v.haiMat;
                if (v.haiMat) { m.EnableKeyword("_EMISSION"); m.SetColor("_EmissionColor", v.mau * 0.382f); m.globalIlluminationFlags = MaterialGlobalIlluminationFlags.None; }
                // texture vẽ bởi Gemini (Nano Banana Pro), lặp theo UV của tau.py (1 ô = 2,618 m)
                string texTen = v.ten switch
                {
                    "Mat_Wood_Hull" or "Mat_Hull_Bottom" => "go_than",
                    "Mat_Deck" => "go_boong",
                    "Mat_Sail_Main" or "Mat_Team_Stripe" => "vai_buom",
                    _ => null
                };
                var tex = texTen == null ? null : NapTexture($"Assets/PhaoHam/TexTau/{texTen}.png");
                if (tex != null)
                {
                    m.SetTexture("_BaseMap", tex);
                    m.SetTextureScale("_BaseMap", texTen == "vai_buom" ? Vector2.one : Vector2.one * 0.5f);   // ván gỗ to gấp đôi
                    m.SetColor("_BaseColor", v.ten switch
                    {
                        "Mat_Hull_Bottom" => new Color(0.55f, 0.5f, 0.48f),
                        "Mat_Team_Stripe" => v.mau,
                        _ => Color.white
                    });
                    if (v.haiMat) m.SetColor("_EmissionColor", (v.ten == "Mat_Team_Stripe" ? v.mau : Color.white) * 0.3f);
                    Debug.Log($"[PH] {v.ten} ← {texTen}.png");
                }
                EditorUtility.SetDirty(m);
            }
            AssetDatabase.SaveAssets();
            foreach (var ten in new[] { "Tau_KhuTruc", "Tau_TuanDuong", "Tau_ThietGiap" })
            {
                string p = $"Assets/Resources/Tau/{ten}.fbx";
                var mi = (ModelImporter)AssetImporter.GetAtPath(p);
                mi.animationType = ModelImporterAnimationType.None;
                mi.importAnimation = false; mi.importCameras = false; mi.importLights = false;
                mi.materialImportMode = ModelImporterMaterialImportMode.ImportStandard;
                foreach (var v in VLTau)
                    mi.AddRemap(new AssetImporter.SourceAssetIdentifier(typeof(Material), v.ten), AssetDatabase.LoadAssetAtPath<Material>($"{ThuMucVL}/Tau/{v.ten}.mat"));
                mi.SaveAndReimport();
                var go = AssetDatabase.LoadAssetAtPath<GameObject>(p);
                int r = go.GetComponentsInChildren<Renderer>().Length;
                int thieu = 0;
                foreach (var rr in go.GetComponentsInChildren<Renderer>())
                    foreach (var mm in rr.sharedMaterials) if (mm == null || !AssetDatabase.GetAssetPath(mm).StartsWith(ThuMucVL)) thieu++;
                var b = new Bounds(); bool dau = true;
                foreach (var rr in go.GetComponentsInChildren<Renderer>()) { if (dau) { b = rr.bounds; dau = false; } else b.Encapsulate(rr.bounds); }
                var c0 = FindDeep(go.transform, "Cannon_0");
                Debug.Log($"[PH] model {ten}: {r} renderer, vật liệu chưa ánh xạ {thieu}, khung {b.size}, Cannon_0 {(c0 ? c0.position.ToString() : "THIẾU")}, tâm khung {b.center}");
            }
        }

        /// <summary>Texture Gemini: giữ 2048 px, nén chất lượng cao (BC7), mipmap + lọc dị hướng; lệch mip âm nhẹ cho sắc nét.</summary>
        static Texture2D NapTexture(string p, float lechMip = -0.236f, int diHuong = 8)
        {
            if (!File.Exists(p)) return null;
            var ti = (TextureImporter)AssetImporter.GetAtPath(p);
            ti.wrapMode = TextureWrapMode.Repeat; ti.sRGBTexture = true; ti.mipmapEnabled = true;
            ti.mipmapFilter = TextureImporterMipFilter.KaiserFilter; ti.mipMapBias = lechMip;
            ti.anisoLevel = diHuong; ti.maxTextureSize = 2048; ti.textureCompression = TextureImporterCompression.CompressedHQ;
            DatAndroid(ti, 1024);
            ti.SaveAndReimport();
            return AssetDatabase.LoadAssetAtPath<Texture2D>(p);
        }

        /// <summary>Điện thoại: texture tối đa `co` px, nén ASTC 6x6 (nhẹ, GPU di động đọc trực tiếp).</summary>
        static void DatAndroid(TextureImporter ti, int co)
        {
            ti.SetPlatformTextureSettings(new TextureImporterPlatformSettings
            {
                name = "Android", overridden = true, maxTextureSize = co, format = TextureImporterFormat.ASTC_6x6,
                compressionQuality = 50
            });
        }

        [MenuItem("Pháo Hạm/Build Android (APK)")]
        public static void BuildAndroid()
        {
            ChiDung();
            // ảnh nền menu + bầu trời: 2048 trên điện thoại
            foreach (var p in new[] { "Assets/Resources/UI/keyart.png", "Assets/PhaoHam/TexTheGioi/bau_troi.png" })
                if (File.Exists(p)) { var ti = (TextureImporter)AssetImporter.GetAtPath(p); DatAndroid(ti, 2048); ti.SaveAndReimport(); }
            var nt = UnityEditor.Build.NamedBuildTarget.Android;
            PlayerSettings.SetApplicationIdentifier(nt, "com.phaoham.game");
            PlayerSettings.SetScriptingBackend(nt, ScriptingImplementation.IL2CPP);
            PlayerSettings.Android.targetArchitectures = AndroidArchitecture.ARM64;
            PlayerSettings.Android.forceInternetPermission = true;          // chơi mạng LAN/Tailscale
            PlayerSettings.defaultInterfaceOrientation = UIOrientation.AutoRotation;
            PlayerSettings.allowedAutorotateToLandscapeLeft = true; PlayerSettings.allowedAutorotateToLandscapeRight = true;
            PlayerSettings.allowedAutorotateToPortrait = false; PlayerSettings.allowedAutorotateToPortraitUpsideDown = false;
            PlayerSettings.bundleVersion = "0.2"; PlayerSettings.Android.bundleVersionCode = 2;
            EditorUserBuildSettings.buildAppBundle = false;
            var r = BuildPipeline.BuildPlayer(new BuildPlayerOptions
            {
                scenes = new[] { Canh }, locationPathName = "Build/PhaoHam.apk",
                target = BuildTarget.Android, options = BuildOptions.None
            });
            Debug.Log($"[PH] BUILD ANDROID {r.summary.result} {r.summary.totalSize / 1048576f:F1} MB lỗi {r.summary.totalErrors}");
            if (r.summary.result != UnityEditor.Build.Reporting.BuildResult.Succeeded) EditorApplication.Exit(1);
        }

        static Transform FindDeep(Transform t, string chua)
        {
            if (t.name.Contains(chua)) return t;
            foreach (Transform c in t) { var r = FindDeep(c, chua); if (r) return r; }
            return null;
        }

        static void VatLieuHieuUng()
        {
            var hu = Shader.Find("PhaoHam/HieuUng");
            void HU(string ten, float kieu, BlendMode src, BlendMode dst, bool zw, Color mau, int hang, float memDo = 0)
            {
                var m = TaoHoacLay($"Assets/Resources/VatLieu/{ten}.mat", hu);
                m.SetFloat("_Kieu", kieu); m.SetFloat("_SrcBlend", (float)src); m.SetFloat("_DstBlend", (float)dst);
                m.SetFloat("_ZWrite", zw ? 1 : 0); m.SetColor("_Mau", mau); m.renderQueue = hang;
                m.SetFloat("_MemDo", memDo);   // hạt mềm: mờ khi chạm đảo/tàu (mét)
                EditorUtility.SetDirty(m);
            }
            HU("HatCong", 0, BlendMode.One, BlendMode.One, false, Color.white, 3100, 1.6f);
            HU("HatMo", 1, BlendMode.SrcAlpha, BlendMode.OneMinusSrcAlpha, false, Color.white, 3050, 2.6f);
            HU("Vet", 2, BlendMode.SrcAlpha, BlendMode.OneMinusSrcAlpha, false, Color.white, 3010);
            HU("Vong", 2, BlendMode.SrcAlpha, BlendMode.OneMinusSrcAlpha, false, Color.white, 3020);
            HU("Dan", 3, BlendMode.One, BlendMode.Zero, true, new Color(1f, 0.92f, 0.62f), 2000);
            HU("DanHE", 3, BlendMode.One, BlendMode.Zero, true, new Color(1f, 0.52f, 0.26f), 2000);
            HU("VetTau", 4, BlendMode.SrcAlpha, BlendMode.OneMinusSrcAlpha, false, Color.white, 2950, 0.62f);   // vệt bọt đuôi tàu
            HU("BotHat", 6, BlendMode.SrcAlpha, BlendMode.OneMinusSrcAlpha, false, Color.white, 2960, 0.42f);   // bọt nổi, sóng mũi
            HU("Mua", 5, BlendMode.SrcAlpha, BlendMode.OneMinusSrcAlpha, false, Color.white, 3060);             // hạt mưa
            var nuoc = TaoHoacLay("Assets/Resources/VatLieu/Nuoc.mat", Shader.Find("PhaoHam/Nuoc"));
            nuoc.renderQueue = 2900;
            nuoc.SetFloat("_DoTrong", 4.2f); nuoc.SetFloat("_KhucXa", 0.42f);
            var texNuoc = NapTexture("Assets/PhaoHam/TexTheGioi/mat_nuoc.png", 0, 16);   // mặt nước nhìn xiên → dị hướng 16, không lệch mip (tránh lấp lóa)
            if (texNuoc) nuoc.SetTexture("_TexNuoc", texNuoc);
            EditorUtility.SetDirty(nuoc);

            // đất đảo: cỏ / cát / đá (Gemini), chiếu 3 mặt
            var daoTex = TaoHoacLay("Assets/Resources/VatLieu/DaoTex.mat", Shader.Find("PhaoHam/Dao"));
            foreach (var (prop, ten) in new[] { ("_Co", "co"), ("_Cat", "cat"), ("_Da", "da") })
            {
                var tx = NapTexture($"Assets/PhaoHam/TexTheGioi/{ten}.png");
                if (tx) daoTex.SetTexture(prop, tx); else Debug.LogWarning("[PH] thiếu texture " + ten);
            }
            EditorUtility.SetDirty(daoTex);

            // bầu trời 360° (Gemini) dùng shader Skybox/Panoramic có sẵn
            string pTroi = "Assets/PhaoHam/TexTheGioi/bau_troi.png";
            if (File.Exists(pTroi))
            {
                var ti = (TextureImporter)AssetImporter.GetAtPath(pTroi);
                ti.wrapModeU = TextureWrapMode.Repeat; ti.wrapModeV = TextureWrapMode.Clamp;
                ti.mipmapEnabled = false; ti.npotScale = TextureImporterNPOTScale.None; ti.maxTextureSize = 4096;
                ti.textureCompression = TextureImporterCompression.CompressedHQ;
                ti.SaveAndReimport();
                var anh = AssetDatabase.LoadAssetAtPath<Texture2D>(pTroi);
                var shTroi = Shader.Find("PhaoHam/BauTroi");   // trời theo thời tiết + mây trôi; nước phản chiếu đúng hàm này
                var troi = TaoHoacLay("Assets/Resources/VatLieu/BauTroi.mat", shTroi != null ? shTroi : Shader.Find("Skybox/Panoramic"));
                if (shTroi != null) troi.SetTexture("_PH_TexTroi", anh);
                else
                {
                    troi.SetTexture("_MainTex", anh);
                    troi.SetFloat("_Mapping", 1); troi.SetFloat("_ImageType", 0); troi.SetFloat("_Exposure", 1.05f);
                    troi.SetFloat("_Rotation", 0);
                }
                EditorUtility.SetDirty(troi);
                Debug.Log("[PH] bầu trời Gemini OK (" + troi.shader.name + ")");
            }
            var dat = TaoHoacLay("Assets/Resources/VatLieu/Dat.mat", Shader.Find("PhaoHam/DatMau"));
            EditorUtility.SetDirty(dat);

            // (phiên Môi trường) cảnh vật sống: hải âu, cá chuồn — GPU instancing (CanhVat.cs)
            var shCv = Shader.Find("PhaoHam/CanhVat");
            void CV(string ten, float toc, float bienDo, float luon)
            {
                var m = TaoHoacLay($"Assets/Resources/VatLieu/{ten}.mat", shCv);
                m.enableInstancing = true;
                m.SetFloat("_TocDo", toc); m.SetFloat("_BienDo", bienDo); m.SetFloat("_Luon", luon);
                EditorUtility.SetDirty(m);
            }
            CV("HaiAu", 6.8f, 0.62f, 1);
            CV("CaChuon", 42, 0.042f, 0);
            // cầu vồng, chùm đèn hải đăng, quầng đèn — ánh sáng cộng
            var shPt = Shader.Find("PhaoHam/PhuTrong");
            void PT(string ten, float kieu, Color mau, int hang)
            {
                var m = TaoHoacLay($"Assets/Resources/VatLieu/{ten}.mat", shPt);
                m.SetFloat("_Kieu", kieu); m.SetColor("_Mau", mau); m.SetFloat("_CuongDo", 0); m.renderQueue = hang;
                EditorUtility.SetDirty(m);
            }
            PT("CauVong", 0, Color.white, 3005);
            PT("ChumDen", 1, new Color(1f, 0.9f, 0.62f), 3070);
            PT("QuangDen", 2, new Color(1f, 0.86f, 0.5f), 3071);
            AssetDatabase.SaveAssets();
        }

        static void Prefab()
        {
            var g = new GameObject("TauMang");
            g.AddComponent<NetworkObject>();
            // (phiên 2) không dùng NetworkTransform: ShipNet tự đồng bộ vị trí (dự đoán + nội suy), xem ShipNet.DiChuyen.cs
            g.AddComponent<ShipNet>();
            PrefabUtility.SaveAsPrefabAsset(g, "Assets/Resources/Mang/TauMang.prefab");
            Object.DestroyImmediate(g);

            var t = new GameObject("TranDau");
            t.AddComponent<NetworkObject>();
            t.AddComponent<TranDau>();
            PrefabUtility.SaveAsPrefabAsset(t, "Assets/Resources/Mang/TranDau.prefab");
            Object.DestroyImmediate(t);
            AssetDatabase.SaveAssets();
            AssetDatabase.ImportAsset("Assets/Resources/Mang/TauMang.prefab", ImportAssetOptions.ForceUpdate);
            AssetDatabase.ImportAsset("Assets/Resources/Mang/TranDau.prefab", ImportAssetOptions.ForceUpdate);
            foreach (var p in new[] { "TauMang", "TranDau" })
            {
                var no = AssetDatabase.LoadAssetAtPath<GameObject>($"Assets/Resources/Mang/{p}.prefab").GetComponent<NetworkObject>();
                Debug.Log($"[PH] prefab {p} hash {no.PrefabIdHash}");
            }
        }

        static void DungCanh()
        {
            var scene = EditorSceneManager.NewScene(NewSceneSetup.DefaultGameObjects, NewSceneMode.Single);
            var cam = Camera.main;
            cam.nearClipPlane = 0.5f; cam.farClipPlane = 5200; cam.fieldOfView = 42;
            cam.gameObject.AddComponent<DieuKhien>();
            var ucd = cam.GetComponent<UniversalAdditionalCameraData>();
            if (ucd == null) ucd = cam.gameObject.AddComponent<UniversalAdditionalCameraData>();
            ucd.renderPostProcessing = true;
            ucd.antialiasing = AntialiasingMode.SubpixelMorphologicalAntiAliasing;   // điện thoại đổi sang FXAA lúc chạy (ThoiTiet)
            ucd.antialiasingQuality = AntialiasingQuality.High;

            string duongDanVP = "Assets/PhaoHam/HauKy.asset";
            var vp = AssetDatabase.LoadAssetAtPath<VolumeProfile>(duongDanVP);
            if (vp == null) { vp = ScriptableObject.CreateInstance<VolumeProfile>(); AssetDatabase.CreateAsset(vp, duongDanVP); }
            T Them<T>() where T : VolumeComponent { if (vp.TryGet<T>(out var c)) return c; var n = vp.Add<T>(true); AssetDatabase.AddObjectToAsset(n, vp); return n; }
            // hậu kỳ tươi sáng: bloom bắt mặt trời/lấp lánh nước/lửa (ngưỡng ~1 → chỉ vùng HDR), màu ấm nhẹ, tương phản vừa
            var bloom = Them<Bloom>(); bloom.intensity.Override(0.42f); bloom.threshold.Override(0.92f);
            bloom.scatter.Override(0.618f); bloom.highQualityFiltering.Override(true);
            var tm = Them<Tonemapping>(); tm.mode.Override(TonemappingMode.Neutral);
            var ca = Them<ColorAdjustments>(); ca.saturation.Override(16); ca.postExposure.Override(0.1f); ca.contrast.Override(10);
            var wb = Them<WhiteBalance>(); wb.temperature.Override(4); wb.tint.Override(0);
            var vg = Them<Vignette>(); vg.intensity.Override(0.16f); vg.smoothness.Override(0.42f);
            EditorUtility.SetDirty(vp);
            AssetDatabase.SaveAssets();
            var vol = new GameObject("HauKy").AddComponent<Volume>();
            vol.isGlobal = true; vol.sharedProfile = vp;

            var game = new GameObject("Game");
            var nm = game.AddComponent<NetworkManager>();
            var utp = game.AddComponent<UnityTransport>();
            if (nm.NetworkConfig == null) nm.NetworkConfig = new NetworkConfig();
            nm.NetworkConfig.NetworkTransport = utp;
            nm.NetworkConfig.TickRate = 30;
            nm.NetworkConfig.EnableSceneManagement = false;
            nm.NetworkConfig.ConnectionApproval = true;
            game.AddComponent<Mang>();
            game.AddComponent<QuanLyDan>();
            game.AddComponent<TheGioi>();
            game.AddComponent<GiaoDien>();
            game.AddComponent<Game>();

            EditorSceneManager.SaveScene(scene, Canh);
            EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(Canh, true) };
        }

        static void CaiURP()
        {
            void Cai(RenderPipelineAsset a)
            {
                if (a is UniversalRenderPipelineAsset u)
                {
                    bool mb = a.name.ToLower().Contains("mobile");
                    if (mb)
                    {   // điện thoại: bóng gần, 1 tầng, không MSAA/HDR, vẽ ở 80% độ phân giải, không chép màu cảnh (nước không khúc xạ)
                        u.shadowDistance = 262; u.shadowCascadeCount = 1; u.msaaSampleCount = 1; u.supportsHDR = false;
                        u.renderScale = 0.8f; u.supportsCameraOpaqueTexture = false;
                    }
                    else
                    {   // PC: bóng 424 m 2 tầng, MSAA 4× (dây buồm, mép tàu) + SMAA trên camera; chép màu cảnh cho khúc xạ nước
                        u.shadowDistance = 424; u.shadowCascadeCount = 2; u.msaaSampleCount = 4; u.supportsHDR = true;
                        u.renderScale = 1f; u.supportsCameraOpaqueTexture = true;
                        ThemLamNet(u);
                    }
                    u.supportsCameraDepthTexture = true;   // nước đọc độ sâu: bọt bờ, vùng nông; hạt mềm
                    EditorUtility.SetDirty(u);
                    Debug.Log($"[PH] URP {a.name}: bóng {u.shadowDistance} m, MSAA {u.msaaSampleCount}, scale {u.renderScale}");
                }
            }
            Cai(GraphicsSettings.defaultRenderPipeline);
            for (int i = 0; i < QualitySettings.names.Length; i++) Cai(QualitySettings.GetRenderPipelineAssetAt(i));
            int pc = System.Array.FindIndex(QualitySettings.names, n => n.ToLower().Contains("pc") || n.ToLower().Contains("high"));
            if (pc >= 0) QualitySettings.SetQualityLevel(pc, true);
            Debug.Log("[PH] chất lượng: " + string.Join(",", QualitySettings.names) + " → " + QualitySettings.names[QualitySettings.GetQualityLevel()]);
        }

        /// <summary>Làm nét nhẹ sau hậu kỳ (chỉ renderer PC): FullScreenPassRendererFeature + shader PhaoHam/LamNet.</summary>
        static void ThemLamNet(UniversalRenderPipelineAsset u)
        {
            var so = new SerializedObject(u);
            var ds = so.FindProperty("m_RendererDataList");
            if (ds == null || ds.arraySize == 0) return;
            var data = ds.GetArrayElementAtIndex(0).objectReferenceValue as ScriptableRendererData;
            var sh = Shader.Find("PhaoHam/LamNet");
            if (data == null || sh == null || data.name.ToLower().Contains("mobile")) { Debug.LogWarning("[PH] bỏ qua làm nét"); return; }
            var mat = TaoHoacLay(ThuMucVL + "/LamNet.mat", sh);
            mat.SetFloat("_DoNet", 0.26f);
            EditorUtility.SetDirty(mat);
            FullScreenPassRendererFeature f = null;
            foreach (var rf in data.rendererFeatures) if (rf is FullScreenPassRendererFeature fs && rf.name == "LamNet") f = fs;
            if (f == null)
            {   // giống cách trình biên tập URP thêm feature: thêm vào asset + danh sách + bản đồ localId
                f = ScriptableObject.CreateInstance<FullScreenPassRendererFeature>();
                f.name = "LamNet";
                AssetDatabase.AddObjectToAsset(f, data);
                AssetDatabase.TryGetGUIDAndLocalFileIdentifier(f, out _, out long id);
                var sd = new SerializedObject(data);
                var ls = sd.FindProperty("m_RendererFeatures");
                ls.arraySize++; ls.GetArrayElementAtIndex(ls.arraySize - 1).objectReferenceValue = f;
                var map = sd.FindProperty("m_RendererFeatureMap");
                map.arraySize++; map.GetArrayElementAtIndex(map.arraySize - 1).longValue = id;
                sd.ApplyModifiedProperties();
            }
            f.passMaterial = mat;
            f.injectionPoint = FullScreenPassRendererFeature.InjectionPoint.AfterRenderingPostProcessing;
            f.fetchColorBuffer = true;
            // TẮT: FullScreenPass sau hậu kỳ làm PostProcessPassRenderGraph (URP 17, Unity 6000.3) ném NullReference
            // mỗi khung → màn hình xám. Giữ feature trong asset để bật lại khi URP sửa lỗi.
            f.SetActive(false);
            EditorUtility.SetDirty(f); EditorUtility.SetDirty(data);
            Debug.Log("[PH] làm nét (LamNet) trên " + data.name + " — đang tắt (lỗi hậu kỳ URP)");
        }

        static void CaiPlayer()
        {
            PlayerSettings.productName = "Pháo Hạm";
            PlayerSettings.companyName = "PhaoHam";
            PlayerSettings.runInBackground = true;
            PlayerSettings.fullScreenMode = FullScreenMode.Windowed;
            PlayerSettings.defaultScreenWidth = 1618; PlayerSettings.defaultScreenHeight = 1000;
            PlayerSettings.resizableWindow = true;
            PlayerSettings.visibleInBackground = true;
            // Windows: DirectX 11 (DX12 biên dịch pipeline lúc chơi → khựng mỗi lần hiệu ứng mới xuất hiện)
            PlayerSettings.SetUseDefaultGraphicsAPIs(BuildTarget.StandaloneWindows64, false);
            PlayerSettings.SetGraphicsAPIs(BuildTarget.StandaloneWindows64, new[] { GraphicsDeviceType.Direct3D11 });
        }

        public static void Build()
        {
            var r = BuildPipeline.BuildPlayer(new BuildPlayerOptions
            {
                scenes = new[] { Canh }, locationPathName = "Build/PhaoHam.exe",
                target = BuildTarget.StandaloneWindows64, options = BuildOptions.None
            });
            Debug.Log($"[PH] BUILD {r.summary.result} {r.summary.totalSize / 1048576f:F1} MB lỗi {r.summary.totalErrors}");
            if (r.summary.result != UnityEditor.Build.Reporting.BuildResult.Succeeded) EditorApplication.Exit(1);
        }
    }
}
