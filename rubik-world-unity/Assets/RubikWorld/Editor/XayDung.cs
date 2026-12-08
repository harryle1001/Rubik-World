using System.IO;
using Unity.Netcode;
using Unity.Netcode.Transports.UTP;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace RubikWorld
{
    /// <summary>Dựng toàn bộ dự án bằng mã rồi build.
    /// Unity.exe -batchmode -quit -projectPath "D:/CLAUDE CODE/RubikWorld-Unity" -executeMethod RubikWorld.XayDung.ChayHet
    /// (…BuildAndroid cho APK). Cảnh chỉ chứa camera, đèn, hậu kỳ, NetworkManager + DieuPhoi — đảo dựng lúc chạy (DungCanh).</summary>
    public static class XayDung
    {
        const string Canh = "Assets/RubikWorld/Main.unity";
        const string VLDir = "Assets/Resources/VatLieu";
        const string TexDir = "Assets/RubikWorld/Tex";

        [MenuItem("Đảo Rubik/Dựng lại tất cả + build Windows")]
        public static void ChayHet() { ChiDung(); Build(); }

        [MenuItem("Đảo Rubik/Dựng lại (không build)")]
        public static void ChiDung()
        {
            Directory.CreateDirectory(VLDir);
            AssetDatabase.Refresh();
            CaiURP();
            TaoTexture();
            VatLieu();
            Prefab();
            DungCanh();
            CaiPlayer();
            AssetDatabase.SaveAssets();
            Debug.Log("[RW] XAYDUNG OK");
        }

        // ══════════ URP: 2 mức Mobile / PC ══════════
        static void CaiURP()
        {
            for (int i = 0; i < QualitySettings.names.Length; i++)
            {
                if (QualitySettings.GetRenderPipelineAssetAt(i) is not UniversalRenderPipelineAsset u) continue;
                bool mb = QualitySettings.names[i].ToLower().Contains("mobile");
                if (mb) { u.shadowDistance = 55; u.shadowCascadeCount = 1; u.msaaSampleCount = 1; u.supportsHDR = false; u.renderScale = 0.8f; u.supportsCameraOpaqueTexture = false; }
                else { u.shadowDistance = 233; u.shadowCascadeCount = 4; u.msaaSampleCount = 4; u.supportsHDR = true; u.renderScale = 1f; u.supportsCameraOpaqueTexture = true; }
                u.supportsCameraDepthTexture = true;
                if (!mb) ThemVienMuc(u);
                EditorUtility.SetDirty(u);
                Debug.Log($"[RW] URP {QualitySettings.names[i]}: bóng {u.shadowDistance} m × {u.shadowCascadeCount} tầng, MSAA {u.msaaSampleCount}, scale {u.renderScale}");
            }
            int pc = System.Array.FindIndex(QualitySettings.names, n => n.ToLower().Contains("pc"));
            if (pc >= 0) QualitySettings.SetQualityLevel(pc, true);
        }

        /// <summary>Viền mực hoạt hình (PC): dùng lại FullScreenPassRendererFeature có sẵn trên renderer PC, gắn shader VienMuc.
        /// Shader tự bỏ qua khi _RW_Toon = 0 (chế độ ảnh thật).</summary>
        static void ThemVienMuc(UniversalRenderPipelineAsset u)
        {
            var so = new SerializedObject(u);
            var ds = so.FindProperty("m_RendererDataList");
            if (ds == null || ds.arraySize == 0) return;
            var data = ds.GetArrayElementAtIndex(0).objectReferenceValue as ScriptableRendererData;
            var sh = Shader.Find("RubikWorld/VienMuc");
            if (data == null || sh == null) { Debug.LogWarning("[RW] bỏ qua viền mực"); return; }
            Directory.CreateDirectory(VLDir);
            string p = VLDir + "/VienMuc.mat";
            var m = AssetDatabase.LoadAssetAtPath<Material>(p);
            if (m == null) { m = new Material(sh); AssetDatabase.CreateAsset(m, p); } else m.shader = sh;
            FullScreenPassRendererFeature f = null;
            foreach (var x in data.rendererFeatures) if (x is FullScreenPassRendererFeature fs) f = fs;
            if (f == null) { Debug.LogWarning("[RW] renderer PC không có FullScreenPassRendererFeature"); return; }
            f.name = "VienMuc";
            f.passMaterial = m;
            f.injectionPoint = FullScreenPassRendererFeature.InjectionPoint.BeforeRenderingPostProcessing;
            f.fetchColorBuffer = true;
            f.requirements = ScriptableRenderPassInput.Depth | ScriptableRenderPassInput.Normal;
            f.SetActive(true);
            EditorUtility.SetDirty(f); EditorUtility.SetDirty(data);
            Debug.Log("[RW] viền mực: gắn vào " + data.name);
        }

        // ══════════ texture tự sinh (lặp liền mạch) ══════════
        static float Bam(int x, int y) { uint h = (uint)(x * 374761393) + (uint)(y * 668265263) + 1442695041u; h = (h ^ (h >> 13)) * 1274126177u; return ((h ^ (h >> 16)) & 0xffff) / 65535f; }
        static float NhieuLap(float x, float y, int ky)
        {
            int ix = Mathf.FloorToInt(x), iy = Mathf.FloorToInt(y); float fx = x - ix, fy = y - iy;
            fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
            int M(int v) => ((v % ky) + ky) % ky;
            return Mathf.Lerp(Mathf.Lerp(Bam(M(ix), M(iy)), Bam(M(ix + 1), M(iy)), fx), Mathf.Lerp(Bam(M(ix), M(iy + 1)), Bam(M(ix + 1), M(iy + 1)), fx), fy);
        }
        static float FbmLap(float u, float v, int ky0, int tang = 4)
        {
            float s = 0, a = 0.5f, tong = 0; int ky = ky0;
            for (int k = 0; k < tang; k++) { s += a * NhieuLap(u * ky, v * ky, ky); tong += a; ky *= 2; a *= 0.5f; }
            return s / tong;
        }

        static Color O(int o, float u, float v)
        {
            float n = FbmLap(u, v, 8), f = FbmLap(u, v, 32, 3);
            switch (o)
            {
                case 0: return Color.white * (0.95f + 0.05f * n);
                case 1: { float g = 0.84f + 0.12f * n + 0.05f * (f - 0.5f); return new Color(g, g * 0.99f, g * 0.97f); }
                case 2:
                    {   // ngói ống: 4 hàng × 6 cột, mép dưới mỗi hàng đổ bóng
                        float hu = u * 6, hv = v * 4;
                        float fu = hu - Mathf.Floor(hu), fv = hv - Mathf.Floor(hv);
                        float cong = 0.72f + 0.28f * Mathf.Sin(fu * Mathf.PI);
                        float bong = Mathf.Lerp(0.62f, 1f, Mathf.SmoothStep(0, 0.16f, fv));
                        float g = cong * bong * (0.9f + 0.14f * n);
                        return new Color(g, g * 0.97f, g * 0.95f);
                    }
                case 3:
                    {   // đá lát: 4 hàng so le, mỗi viên một độ sáng
                        float hv = v * 4, row = Mathf.Floor(hv), hu = u * 4 + (row % 2) * 0.5f;
                        float fu = hu - Mathf.Floor(hu), fv = hv - row;
                        float mach = Mathf.Min(Mathf.Min(fu, 1 - fu), Mathf.Min(fv, 1 - fv));
                        float vien = Mathf.SmoothStep(0.012f, 0.04f, mach);
                        float id = Bam(Mathf.FloorToInt(hu) % 4, (int)row);
                        float g = Mathf.Lerp(0.6f, (0.82f + 0.12f * id) * (0.92f + 0.1f * f), vien);
                        return new Color(g, g * 0.98f, g * 0.94f);
                    }
                case 4: { float g = 0.7f + 0.1f * n + (Bam((int)(u * 512), (int)(v * 512)) > 0.93f ? 0.12f : 0) - 0.06f * f; return new Color(g, g, g * 1.02f); }
                case 5:
                    {
                        float fu = u * 4 - Mathf.Floor(u * 4);
                        float vat = FbmLap(u * 0.25f, v * 4, 8, 3);
                        float g = (0.8f + 0.16f * vat) * Mathf.Lerp(0.66f, 1, Mathf.SmoothStep(0, 0.04f, Mathf.Min(fu, 1 - fu)));
                        return new Color(g, g * 0.95f, g * 0.9f);
                    }
                case 6:
                    {
                        float hv = v * 8, row = Mathf.Floor(hv), hu = u * 4 + (row % 2) * 0.5f;
                        float fu = hu - Mathf.Floor(hu), fv = hv - row;
                        float vien = Mathf.SmoothStep(0.02f, 0.06f, Mathf.Min(Mathf.Min(fu, 1 - fu) * 0.5f, Mathf.Min(fv, 1 - fv)));
                        float g = Mathf.Lerp(0.95f, 0.8f + 0.12f * n, vien);
                        return new Color(g, g * 0.92f, g * 0.88f);
                    }
                default: { float g = 0.86f + 0.08f * n + (Bam((int)(u * 256), (int)(v * 256)) > 0.9f ? -0.08f : 0); return new Color(g, g, g * 0.98f); }
            }
        }

        static void TaoTexture()
        {
            const int K = 512;
            string pAtlas = TexDir + "/atlas.png";
            if (!File.Exists(pAtlas))
            {
                var t = new Texture2D(K * 4, K * 2, TextureFormat.RGB24, false);
                for (int o = 0; o < 8; o++)
                {
                    int ox = (o % 4) * K, oy = (o / 4) * K;
                    for (int y = 0; y < K; y++)
                        for (int x = 0; x < K; x++)
                            t.SetPixel(ox + x, oy + y, O(o, (x + 0.5f) / K, (y + 0.5f) / K));
                }
                File.WriteAllBytes(pAtlas, t.EncodeToPNG());
                Object.DestroyImmediate(t);
            }
            string pLa = TexDir + "/la.png";
            if (!File.Exists(pLa))
            {
                const int N = 512;
                var c = new Color[N * N];
                var nen = new Color(0.62f, 0.74f, 0.52f, 0);
                for (int i = 0; i < c.Length; i++) c[i] = nen;
                var rnd = new System.Random(7);
                // cành nhỏ giữa cụm
                for (int k = 0; k < 21; k++)
                {
                    float a = (float)rnd.NextDouble() * 6.28f, r0 = 0.04f, r1 = 0.26f + (float)rnd.NextDouble() * 0.12f;
                    for (float s = r0; s < r1; s += 0.002f)
                    {
                        int x = (int)((0.5f + Mathf.Cos(a) * s) * N), y = (int)((0.5f + Mathf.Sin(a) * s) * N);
                        for (int dx = -1; dx <= 1; dx++) for (int dy = -1; dy <= 1; dy++) { int px = x + dx, py = y + dy; if (px >= 0 && py >= 0 && px < N && py < N) c[py * N + px] = new Color(0.45f, 0.38f, 0.3f, 1); }
                    }
                }
                // 34 lá bồ đề (hình tim, đuôi nhọn dài), vẽ từ trong ra ngoài
                for (int k = 0; k < 34; k++)
                {
                    float a = k * 2.39996f + (float)rnd.NextDouble() * 0.5f;
                    float r = 0.08f + 0.3f * Mathf.Sqrt((k + 0.5f) / 34f);
                    Vector2 goc = new Vector2(0.5f, 0.5f) + new Vector2(Mathf.Cos(a), Mathf.Sin(a)) * (r - 0.08f);
                    Vector2 truc = new Vector2(Mathf.Cos(a + ((float)rnd.NextDouble() - 0.5f) * 0.9f), Mathf.Sin(a + ((float)rnd.NextDouble() - 0.5f) * 0.9f));
                    Vector2 ngang = new(-truc.y, truc.x);
                    float dai = 0.15f + (float)rnd.NextDouble() * 0.06f, rong = dai * 0.62f;
                    float sang = 0.78f + (float)rnd.NextDouble() * 0.22f;
                    Color mau = new Color(0.86f * sang, 1.0f * sang, 0.78f * sang, 1);
                    int x0 = Mathf.Max(0, (int)((goc.x - dai) * N)), x1 = Mathf.Min(N - 1, (int)((goc.x + dai) * N));
                    int y0 = Mathf.Max(0, (int)((goc.y - dai) * N)), y1 = Mathf.Min(N - 1, (int)((goc.y + dai) * N));
                    for (int y = y0; y <= y1; y++)
                        for (int x = x0; x <= x1; x++)
                        {
                            Vector2 p = new Vector2((x + 0.5f) / N, (y + 0.5f) / N) - goc;
                            float u = Vector2.Dot(p, truc) / dai, v = Vector2.Dot(p, ngang) / rong;
                            if (u < 0 || u > 1) continue;
                            // nửa bề rộng: tim tròn ở gốc, thon dần thành đuôi nhọn
                            float hw = u < 0.3f ? Mathf.Sqrt(u / 0.3f) * 0.92f + 0.08f * Mathf.Sin(u * 10) : Mathf.Pow((1 - u) / 0.7f, 1.6f);
                            if (Mathf.Abs(v) > hw * 0.5f) continue;
                            float gan = Mathf.Abs(v) < 0.025f ? 1.12f : 1;
                            float vien = Mathf.Abs(v) > hw * 0.44f ? 0.86f : 1;
                            float ben = 0.95f + 0.05f * Mathf.Sin(u * 26 + Mathf.Abs(v) * 20);
                            var m = mau * gan * vien * ben * Mathf.Lerp(0.86f, 1.06f, u); m.a = 1;
                            c[y * N + x] = m;
                        }
                }
                var t = new Texture2D(N, N, TextureFormat.RGBA32, false);
                t.SetPixels(c); t.Apply();
                File.WriteAllBytes(pLa, t.EncodeToPNG());
                Object.DestroyImmediate(t);
            }
            AssetDatabase.Refresh();
            NapTex(pAtlas, false, 2048, 1024);
            NapTex(pLa, true, 512, 512);
            foreach (var p in new[] { "co", "cat", "da", "mat_nuoc" }) NapTex($"{TexDir}/{p}.png", false, 2048, 1024);
            NapTex($"{TexDir}/bau_troi.png", false, 4096, 2048, false);
        }

        static Texture2D NapTex(string p, bool alpha, int pc, int dt, bool mip = true)
        {
            var ti = (TextureImporter)AssetImporter.GetAtPath(p);
            if (ti == null) { Debug.LogWarning("[RW] thiếu " + p); return null; }
            ti.wrapMode = TextureWrapMode.Repeat; ti.sRGBTexture = true; ti.mipmapEnabled = mip;
            ti.anisoLevel = 8; ti.maxTextureSize = pc; ti.textureCompression = TextureImporterCompression.CompressedHQ;
            ti.alphaIsTransparency = alpha;
            if (alpha) { ti.mipMapsPreserveCoverage = true; ti.alphaTestReferenceValue = 0.5f; }
            var a = ti.GetPlatformTextureSettings("Android");
            a.overridden = true; a.maxTextureSize = dt; a.format = TextureImporterFormat.ASTC_6x6;
            ti.SetPlatformTextureSettings(a);
            ti.SaveAndReimport();
            return AssetDatabase.LoadAssetAtPath<Texture2D>(p);
        }

        // ══════════ vật liệu (Resources/VatLieu — DieuPhoi nạp lúc chạy) ══════════
        static Material Tao(string ten, string shader)
        {
            var sh = Shader.Find(shader);
            if (sh == null) { Debug.LogError("[RW] KHÔNG THẤY SHADER " + shader); return null; }
            string p = $"{VLDir}/{ten}.mat";
            var m = AssetDatabase.LoadAssetAtPath<Material>(p);
            if (m == null) { m = new Material(sh); AssetDatabase.CreateAsset(m, p); } else m.shader = sh;
            return m;
        }
        static Texture2D T(string ten) => AssetDatabase.LoadAssetAtPath<Texture2D>($"{TexDir}/{ten}.png");

        static void VatLieu()
        {
            var k = Tao("Khoi", "RubikWorld/Khoi"); k.SetTexture("_Atlas", T("atlas")); k.SetFloat("_VanManh", 1);
            var cay = Tao("Cay", "RubikWorld/Song"); cay.SetTexture("_BaseMap", T("la")); cay.SetFloat("_Kieu", 0); cay.SetFloat("_Cull", 0); cay.SetFloat("_Cat", 0.5f); cay.SetFloat("_XuyenSang", 0.42f);
            var co = Tao("Co", "RubikWorld/Song"); co.SetFloat("_Kieu", 1); co.SetFloat("_Cull", 0);
            var ng = Tao("Nguoi", "RubikWorld/Song"); ng.SetFloat("_Kieu", 2); ng.SetFloat("_Cull", 2);
            var dao = Tao("Dao", "RubikWorld/Dao"); dao.SetTexture("_Co", T("co")); dao.SetTexture("_Cat", T("cat")); dao.SetTexture("_Da", T("da"));
            dao.SetFloat("_CoTex", 8); dao.SetFloat("_CaoCat", -0.62f);
            var nuoc = Tao("Nuoc", "RubikWorld/Nuoc"); nuoc.SetTexture("_TexNuoc", T("mat_nuoc"));
            nuoc.SetColor("_MauNong", new Color(0.27f, 0.89f, 0.78f)); nuoc.SetColor("_MauSau", new Color(0.04f, 0.33f, 0.5f));
            nuoc.SetFloat("_BienDo", 0.62f); nuoc.SetFloat("_DoSauNong", 4.2f);
            var troi = Tao("BauTroi", "RubikWorld/BauTroi"); troi.SetTexture("_PH_TexTroi", T("bau_troi"));
            var chim = Tao("Chim", "RubikWorld/CanhVat"); chim.enableInstancing = true; chim.SetFloat("_Luon", 1); chim.SetFloat("_BienDo", 0.26f); chim.SetFloat("_TocDo", 9);
            foreach (var m in new[] { k, cay, co, ng, dao, nuoc, troi, chim }) if (m) EditorUtility.SetDirty(m);
            AssetDatabase.SaveAssets();
        }

        // ══════════ prefab người chơi mạng ══════════
        const string PrefabNC = "Assets/Resources/NguoiChoi.prefab";
        static void Prefab()
        {
            var go = new GameObject("NguoiChoi");
            go.AddComponent<NetworkObject>();
            go.AddComponent<NguoiChoi>();
            PrefabUtility.SaveAsPrefabAsset(go, PrefabNC);
            Object.DestroyImmediate(go);
        }

        // ══════════ cảnh ══════════
        static void DungCanh()
        {
            EditorSceneManager.NewScene(NewSceneSetup.DefaultGameObjects, NewSceneMode.Single);
            var cam = Camera.main;
            cam.fieldOfView = 42; cam.nearClipPlane = 0.3f; cam.farClipPlane = 4200;
            var ucd = cam.GetComponent<UniversalAdditionalCameraData>();
            if (ucd == null) ucd = cam.gameObject.AddComponent<UniversalAdditionalCameraData>();
            ucd.renderPostProcessing = true;
            ucd.antialiasing = AntialiasingMode.SubpixelMorphologicalAntiAliasing; ucd.antialiasingQuality = AntialiasingQuality.High;
            var sun = Object.FindFirstObjectByType<Light>();
            sun.shadows = LightShadows.Soft; sun.shadowBias = 0.04f; sun.shadowNormalBias = 0.4f;
            RenderSettings.sun = sun;

            string pVP = "Assets/RubikWorld/HauKy.asset";
            var vp = AssetDatabase.LoadAssetAtPath<VolumeProfile>(pVP);
            if (vp == null) { vp = ScriptableObject.CreateInstance<VolumeProfile>(); AssetDatabase.CreateAsset(vp, pVP); }
            T2 Them<T2>() where T2 : VolumeComponent { if (vp.TryGet<T2>(out var c)) return c; var n = vp.Add<T2>(true); AssetDatabase.AddObjectToAsset(n, vp); return n; }
            var bloom = Them<Bloom>(); bloom.intensity.Override(0.5f); bloom.threshold.Override(0.9f); bloom.scatter.Override(0.618f); bloom.highQualityFiltering.Override(true);
            var tm = Them<Tonemapping>(); tm.mode.Override(TonemappingMode.ACES);
            var ca = Them<ColorAdjustments>(); ca.saturation.Override(10); ca.postExposure.Override(0.26f); ca.contrast.Override(8);
            var wb = Them<WhiteBalance>(); wb.temperature.Override(6);
            var smh = Them<ShadowsMidtonesHighlights>(); smh.shadows.Override(new Vector4(0.92f, 0.96f, 1.08f, 0)); smh.highlights.Override(new Vector4(1.06f, 1.0f, 0.92f, 0));
            var vg = Them<Vignette>(); vg.intensity.Override(0.18f); vg.smoothness.Override(0.42f);
            EditorUtility.SetDirty(vp); AssetDatabase.SaveAssets();
            var vol = new GameObject("HauKy").AddComponent<Volume>(); vol.isGlobal = true; vol.sharedProfile = vp;

            var game = new GameObject("Game");
            var nm = game.AddComponent<NetworkManager>();
            var utp = game.AddComponent<UnityTransport>();
            if (nm.NetworkConfig == null) nm.NetworkConfig = new NetworkConfig();
            nm.NetworkConfig.NetworkTransport = utp;
            nm.NetworkConfig.TickRate = 30;
            nm.NetworkConfig.EnableSceneManagement = false;
            nm.NetworkConfig.PlayerPrefab = AssetDatabase.LoadAssetAtPath<GameObject>(PrefabNC);
            game.AddComponent<DieuPhoi>();
            EditorSceneManager.SaveScene(UnityEngine.SceneManagement.SceneManager.GetActiveScene(), Canh);
            EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(Canh, true) };
        }

        static void CaiPlayer()
        {
            PlayerSettings.productName = "Đảo Rubik 3D Unity";
            PlayerSettings.companyName = "RubikWorld";
            PlayerSettings.runInBackground = true;
            PlayerSettings.visibleInBackground = true;
            PlayerSettings.fullScreenMode = FullScreenMode.Windowed;
            PlayerSettings.defaultScreenWidth = 1618; PlayerSettings.defaultScreenHeight = 1000;
            PlayerSettings.resizableWindow = true;
            PlayerSettings.SetUseDefaultGraphicsAPIs(BuildTarget.StandaloneWindows64, false);
            PlayerSettings.SetGraphicsAPIs(BuildTarget.StandaloneWindows64, new[] { GraphicsDeviceType.Direct3D11 });
        }

        public static void Build()
        {
            var r = BuildPipeline.BuildPlayer(new BuildPlayerOptions { scenes = new[] { Canh }, locationPathName = "Build/DaoRubik3DUnity.exe", target = BuildTarget.StandaloneWindows64, options = BuildOptions.None });
            Debug.Log($"[RW] BUILD {r.summary.result} {r.summary.totalSize / 1048576f:F1} MB lỗi {r.summary.totalErrors}");
            if (r.summary.result != UnityEditor.Build.Reporting.BuildResult.Succeeded) EditorApplication.Exit(1);
        }

        public static void BuildAndroid()
        {
            ChiDung();
            var nt = UnityEditor.Build.NamedBuildTarget.Android;
            PlayerSettings.SetApplicationIdentifier(nt, "vn.truongrubik.island3d");
            PlayerSettings.SetScriptingBackend(nt, ScriptingImplementation.IL2CPP);
            PlayerSettings.Android.targetArchitectures = AndroidArchitecture.ARM64;
            PlayerSettings.Android.forceInternetPermission = true;
            PlayerSettings.defaultInterfaceOrientation = UIOrientation.AutoRotation;
            PlayerSettings.allowedAutorotateToPortrait = false; PlayerSettings.allowedAutorotateToPortraitUpsideDown = false;
            PlayerSettings.allowedAutorotateToLandscapeLeft = true; PlayerSettings.allowedAutorotateToLandscapeRight = true;
            int mb = System.Array.FindIndex(QualitySettings.names, n => n.ToLower().Contains("mobile"));
            if (mb >= 0) QualitySettings.SetQualityLevel(mb, true);
            EditorUserBuildSettings.buildAppBundle = false;
            var r = BuildPipeline.BuildPlayer(new BuildPlayerOptions { scenes = new[] { Canh }, locationPathName = "Build/DaoRubik3DUnity.apk", target = BuildTarget.Android, options = BuildOptions.None });
            Debug.Log($"[RW] BUILD ANDROID {r.summary.result} {r.summary.totalSize / 1048576f:F1} MB lỗi {r.summary.totalErrors}");
            if (r.summary.result != UnityEditor.Build.Reporting.BuildResult.Succeeded) EditorApplication.Exit(1);
        }
    }
}
