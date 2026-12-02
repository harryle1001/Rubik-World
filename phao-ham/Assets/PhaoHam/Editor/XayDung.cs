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

        static Texture2D NapTexture(string p)
        {
            if (!File.Exists(p)) return null;
            var ti = (TextureImporter)AssetImporter.GetAtPath(p);
            ti.wrapMode = TextureWrapMode.Repeat; ti.sRGBTexture = true; ti.mipmapEnabled = true;
            ti.anisoLevel = 8; ti.maxTextureSize = 2048; ti.textureCompression = TextureImporterCompression.CompressedHQ;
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
            void HU(string ten, float kieu, BlendMode src, BlendMode dst, bool zw, Color mau, int hang)
            {
                var m = TaoHoacLay($"Assets/Resources/VatLieu/{ten}.mat", hu);
                m.SetFloat("_Kieu", kieu); m.SetFloat("_SrcBlend", (float)src); m.SetFloat("_DstBlend", (float)dst);
                m.SetFloat("_ZWrite", zw ? 1 : 0); m.SetColor("_Mau", mau); m.renderQueue = hang;
                EditorUtility.SetDirty(m);
            }
            HU("HatCong", 0, BlendMode.One, BlendMode.One, false, Color.white, 3100);
            HU("HatMo", 1, BlendMode.SrcAlpha, BlendMode.OneMinusSrcAlpha, false, Color.white, 3050);
            HU("Vet", 2, BlendMode.SrcAlpha, BlendMode.OneMinusSrcAlpha, false, Color.white, 3010);
            HU("Vong", 2, BlendMode.SrcAlpha, BlendMode.OneMinusSrcAlpha, false, Color.white, 3020);
            HU("Dan", 3, BlendMode.One, BlendMode.Zero, true, new Color(1f, 0.92f, 0.62f), 2000);
            HU("DanHE", 3, BlendMode.One, BlendMode.Zero, true, new Color(1f, 0.52f, 0.26f), 2000);
            var nuoc = TaoHoacLay("Assets/Resources/VatLieu/Nuoc.mat", Shader.Find("PhaoHam/Nuoc"));
            nuoc.renderQueue = 2900;
            var texNuoc = NapTexture("Assets/PhaoHam/TexTheGioi/mat_nuoc.png");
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
                var troi = TaoHoacLay("Assets/Resources/VatLieu/BauTroi.mat", Shader.Find("Skybox/Panoramic"));
                troi.SetTexture("_MainTex", AssetDatabase.LoadAssetAtPath<Texture2D>(pTroi));
                troi.SetFloat("_Mapping", 1); troi.SetFloat("_ImageType", 0); troi.SetFloat("_Exposure", 1.05f);
                troi.SetFloat("_Rotation", 0);
                EditorUtility.SetDirty(troi);
                Debug.Log("[PH] bầu trời Gemini OK");
            }
            var dat = TaoHoacLay("Assets/Resources/VatLieu/Dat.mat", Shader.Find("PhaoHam/DatMau"));
            EditorUtility.SetDirty(dat);
            AssetDatabase.SaveAssets();
        }

        static void Prefab()
        {
            var g = new GameObject("TauMang");
            g.AddComponent<NetworkObject>();
            var nt = g.AddComponent<NetworkTransform>();
            nt.SyncPositionY = false; nt.SyncRotAngleX = false; nt.SyncRotAngleZ = false;
            nt.SyncScaleX = false; nt.SyncScaleY = false; nt.SyncScaleZ = false;
            nt.Interpolate = true;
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
            ucd.antialiasing = AntialiasingMode.SubpixelMorphologicalAntiAliasing;

            string duongDanVP = "Assets/PhaoHam/HauKy.asset";
            var vp = AssetDatabase.LoadAssetAtPath<VolumeProfile>(duongDanVP);
            if (vp == null) { vp = ScriptableObject.CreateInstance<VolumeProfile>(); AssetDatabase.CreateAsset(vp, duongDanVP); }
            T Them<T>() where T : VolumeComponent { if (vp.TryGet<T>(out var c)) return c; var n = vp.Add<T>(true); AssetDatabase.AddObjectToAsset(n, vp); return n; }
            var bloom = Them<Bloom>(); bloom.intensity.Override(0.618f); bloom.threshold.Override(1f);
            var tm = Them<Tonemapping>(); tm.mode.Override(TonemappingMode.Neutral);
            var ca = Them<ColorAdjustments>(); ca.saturation.Override(16); ca.postExposure.Override(0.16f);
            var vg = Them<Vignette>(); vg.intensity.Override(0.16f);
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
                    {   // điện thoại: bóng gần, 1 tầng, không MSAA/HDR, vẽ ở 80% độ phân giải
                        u.shadowDistance = 262; u.shadowCascadeCount = 1; u.msaaSampleCount = 1; u.supportsHDR = false;
                        u.renderScale = 0.8f;
                    }
                    else
                    {   // PC: bóng 424 m 2 tầng, MSAA 2× (+ SMAA trên camera)
                        u.shadowDistance = 424; u.shadowCascadeCount = 2; u.msaaSampleCount = 2; u.supportsHDR = true;
                        u.renderScale = 1f;
                    }
                    u.supportsCameraDepthTexture = true;   // nước đọc độ sâu để vẽ bọt bờ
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
