using System.Collections;
using System.Collections.Generic;
using System.IO;
using System.Text;
using Unity.Netcode;
using Unity.Netcode.Transports.UTP;
using Unity.Profiling;
using UnityEngine;
using static RubikWorld.Hang;

namespace RubikWorld
{
    /// <summary>Điều phối bản thử: dựng cảnh, chọn chất lượng, mạng, camera theo người chơi, và các chế độ tự động theo dòng lệnh:
    ///   -chatluong Mobile|PC · -gio vang|dem · -host · -client 127.0.0.1 · -tudi (người chơi tự đi)
    ///   -chup &lt;thư-mục&gt;            5 góc × (giờ vàng, đêm) → PNG rồi thoát
    ///   -quay &lt;thư-mục&gt; -giay 13   mỗi khung 1 PNG, bước thời gian cố định 1/30 s (không giật khung) rồi thoát
    ///   -do &lt;file.json&gt; -giay 26    đo fps / draw call / tam giác dọc đường bay của video rồi thoát
    ///   -chupsau N -anh &lt;file&gt;      chụp 1 ảnh sau N giây (thử mạng) · -thoatsau N</summary>
    public class DieuPhoi : MonoBehaviour
    {
        public static DieuPhoi I;
        DungCanh canh; SuSong song; ThoiGian gio; Co co;
        Camera cam;
        bool camTuDo;            // camera đang do kịch bản điều khiển (chụp, quay, đo)
        float camYaw = 90, camPitch = 14;

        static string Arg(string ten)
        {
            var a = System.Environment.GetCommandLineArgs();
            for (int i = 0; i < a.Length; i++)
                if (a[i] == ten) return i + 1 < a.Length && !(a[i + 1].Length > 1 && a[i + 1][0] == '-' && char.IsLetter(a[i + 1][1])) ? a[i + 1] : "";
            return null;
        }
        static float ArgF(string ten, float macDinh) => float.TryParse(Arg(ten), System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out var v) ? v : macDinh;

        // 5 góc so sánh (toạ độ WEB: vị trí camera, điểm nhìn) — dùng chung cho tools/chup-web.mjs
        public static readonly (string ten, Vector3 cam, Vector3 nhin)[] GOC =
        {
            ("1-bo-de-nhin-ra", new Vector3(-110.6f, 2.2f, 12.6f), new Vector3(-80f, 5.4f, 8f)),
            ("2-bung-binh", new Vector3(-70f, 9.5f, -13f), new Vector3(-88.14f, 4.5f, 9f)),
            ("3-cong-truong", new Vector3(-72.5f, 2.4f, 9f), new Vector3(-30f, 8f, 9f)),
            ("4-duong-vong", new Vector3(-66.5f, 2.6f, -63.5f), new Vector3(-88f, 2.4f, -26f)),
            ("5-tren-cao", new Vector3(-196f, 89f, 108f), new Vector3(-48f, 2f, -4f)),
        };

        // đường bay video 13 s (toạ độ WEB): thiền dưới bồ đề → vòng qua tượng Rubik → bay lên nhìn mặt tiền trường
        static readonly (float t, Vector3 cam, Vector3 nhin)[] BAY =
        {
            (0f, new Vector3(-110.6f, 1.6f, 10.6f), new Vector3(-88.14f, 5.2f, 9f)),
            (3.4f, new Vector3(-103f, 3.8f, 2.6f), new Vector3(-88.14f, 6.0f, 9f)),
            (6.6f, new Vector3(-95f, 8.5f, -11f), new Vector3(-88.14f, 6.2f, 9f)),
            (9.6f, new Vector3(-75f, 7.5f, -5f), new Vector3(-40f, 8f, 9f)),
            (13f, new Vector3(-67f, 14f, 24f), new Vector3(-22f, 10.5f, 9f)),
        };

        void Awake()
        {
            I = this;
            Application.targetFrameRate = 60;
            QualitySettings.vSyncCount = 0;
            string cl = Arg("-chatluong");
            if (cl != null)
            {
                int i = System.Array.FindIndex(QualitySettings.names, n => n.ToLower() == cl.ToLower());
                if (i >= 0) QualitySettings.SetQualityLevel(i, true);
            }
            bool thap = QualitySettings.names[QualitySettings.GetQualityLevel()].ToLower().Contains("mobile");
            if (thap) Shader.EnableKeyword("PH_THAP"); else Shader.DisableKeyword("PH_THAP");
            Shader.SetGlobalFloat("_RW_Toon", Arg("-toon") != null ? 1 : 0);   // lối vẽ hoạt hình (thử)
            Debug.Log("[RW] chất lượng " + QualitySettings.names[QualitySettings.GetQualityLevel()]);
            string res = Arg("-res");
            if (!string.IsNullOrEmpty(res)) { var p = res.Split('x'); Screen.SetResolution(int.Parse(p[0]), int.Parse(p[1]), FullScreenMode.Windowed); }

            cam = Camera.main;
            cam.farClipPlane = thap ? 377 : 4200;
            ThoiGian.XaToiDa = thap ? 377 : 0;
            NhanVat.DoBong = !thap; cam.nearClipPlane = 0.3f;

            canh = gameObject.AddComponent<DungCanh>();
            float t = Time.realtimeSinceStartup;
            canh.Dung();
            Debug.Log($"[RW] dựng cảnh {(Time.realtimeSinceStartup - t) * 1000:F0} ms");
            song = gameObject.AddComponent<SuSong>(); song.canh = canh; song.Dung();
            gio = gameObject.AddComponent<ThoiGian>(); gio.canh = canh;
            gio.Dat(Arg("-gio") == "dem" ? ThoiGian.Gio.Dem : ThoiGian.Gio.Vang);
            co = new GameObject("Co").AddComponent<Co>();
            co.LaCo = DungCanh.LaCo; co.NenCo = DungCanh.NenCo;
            if (thap) { co.banKinh = 26; co.buoc = 0.618f; }
            NguoiChoi.TuDi = Arg("-tudi") != null;
        }

        void Start()
        {
            var nm = NetworkManager.Singleton;
            var utp = nm.GetComponent<UnityTransport>();
            string client = Arg("-client");
            if (Arg("-host") != null) { utp.SetConnectionData("0.0.0.0", 7777); nm.StartHost(); Debug.Log("[RW] HOST 7777"); }
            else if (client != null) { utp.SetConnectionData(string.IsNullOrEmpty(client) ? "127.0.0.1" : client, 7777); nm.StartClient(); Debug.Log("[RW] CLIENT → " + client); }

            string chup = Arg("-chup"), quay = Arg("-quay"), doFile = Arg("-do");
            if (chup != null) StartCoroutine(ChupGoc(chup));
            else if (quay != null) StartCoroutine(Quay(quay, ArgF("-giay", 13), (int)ArgF("-fps", 30)));
            else if (doFile != null) StartCoroutine(Do(doFile, ArgF("-giay", 26)));
            else if (nm.IsListening == false) { camTuDo = true; DatCam(GOC[0].cam, GOC[0].nhin); }   // không mạng: đứng ở góc mở đầu
            var sun = RenderSettings.sun;
            Debug.Log($"[RW] nắng: {(sun ? sun.name : "KHÔNG CÓ")} bóng={sun?.shadows} mạnh={sun?.shadowStrength} rp={UnityEngine.Rendering.GraphicsSettings.currentRenderPipeline?.name}");
            if (Arg("-thubong") != null)
            {   // thử bóng: khối + tấm nền dùng vật liệu Lit chuẩn của URP cạnh bùng binh
                var lit = UnityEngine.Rendering.GraphicsSettings.currentRenderPipeline.defaultMaterial;
                var nen = GameObject.CreatePrimitive(PrimitiveType.Plane); nen.transform.position = W(-75, 1.3f, 30); nen.transform.localScale = Vector3.one * 2; nen.GetComponent<Renderer>().sharedMaterial = lit;
                var hop = GameObject.CreatePrimitive(PrimitiveType.Cube); hop.transform.position = W(-75, 3.3f, 30); hop.transform.localScale = Vector3.one * 3; hop.GetComponent<Renderer>().sharedMaterial = lit;
            }
            Shader.SetGlobalFloat("_RW_GoLoi", Arg("-goloi") != null ? 1 : 0);
            string gocRieng = Arg("-goc");      // chụp thử 1 góc tuỳ ý: -goc camX,camY,camZ,nhinX,nhinY,nhinZ (toạ độ web) -anh <file>
            if (!string.IsNullOrEmpty(gocRieng))
            {
                var v = System.Array.ConvertAll(gocRieng.Split(','), x => float.Parse(x, System.Globalization.CultureInfo.InvariantCulture));
                camTuDo = true; DatCam(new Vector3(v[0], v[1], v[2]), new Vector3(v[3], v[4], v[5]));
            }
            string anh = Arg("-anh");
            if (anh != null) StartCoroutine(ChupSau(anh, ArgF("-chupsau", 20)));
            float thoat = ArgF("-thoatsau", 0);
            if (thoat > 0) StartCoroutine(Thoat(thoat));
        }

        IEnumerator Thoat(float s) { yield return new WaitForSecondsRealtime(s); Application.Quit(); }

        void DatCam(Vector3 webCam, Vector3 webNhin)
        {
            Vector3 p = W(webCam.x, webCam.y, webCam.z), n = W(webNhin.x, webNhin.y, webNhin.z);
            cam.transform.SetPositionAndRotation(p, Quaternion.LookRotation(n - p));
        }

        void LateUpdate()
        {
            if (camTuDo) return;
            var nc = NguoiChoi.CuaToi;
            if (nc == null) return;
            var ms = UnityEngine.InputSystem.Mouse.current;
            if (ms != null && ms.rightButton.isPressed) { var d = ms.delta.ReadValue(); camYaw += d.x * 0.2f; camPitch = Mathf.Clamp(camPitch - d.y * 0.2f, -5, 55); }
            if (NguoiChoi.TuDi) camYaw = Mathf.LerpAngle(camYaw, nc.transform.eulerAngles.y, Time.deltaTime * 1.6f);
            Vector3 dau = nc.transform.position + Vector3.up * 1.6f;
            var q = Quaternion.Euler(camPitch, camYaw, 0);
            cam.transform.SetPositionAndRotation(dau - q * Vector3.forward * 6.85f + Vector3.up * 0.6f, q);
        }

        // ── chụp 5 góc × 2 giờ
        IEnumerator ChupGoc(string thuMuc)
        {
            camTuDo = true;
            Directory.CreateDirectory(thuMuc);
            yield return new WaitForSecondsRealtime(3);           // nạp shader, dựng cỏ
            foreach (var g in new[] { ThoiGian.Gio.Vang, ThoiGian.Gio.Dem })
            {
                gio.Dat(g);
                foreach (var (ten, c, n) in GOC)
                {
                    DatCam(c, n);
                    co.DungHet(cam.transform.position);
                    for (int f = 0; f < 21; f++) yield return null;     // ổn định TAA/bóng/cỏ
                    string p = Path.Combine(thuMuc, $"unity-{ten}-{(g == ThoiGian.Gio.Vang ? "ngay" : "dem")}.png");
                    yield return new WaitForEndOfFrame();
                    LuuKhung(p);
                    Debug.Log("[RW] chụp " + p);
                }
            }
            yield return new WaitForSecondsRealtime(1);
            Application.Quit();
        }

        /// <summary>Lấy ngay khung vừa vẽ (sau WaitForEndOfFrame) → PNG. Không lệch khung như CaptureScreenshot.</summary>
        static void LuuKhung(string p)
        {
            var tx = ScreenCapture.CaptureScreenshotAsTexture();
            File.WriteAllBytes(p, tx.EncodeToPNG());
            Destroy(tx);
        }

        static Vector3 CatmullRom(Vector3 p0, Vector3 p1, Vector3 p2, Vector3 p3, float t)
        {
            float t2 = t * t, t3 = t2 * t;
            return 0.5f * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
        }

        void DatCamBay(float t)
        {
            t = Mathf.Clamp(t, 0, BAY[^1].t);
            int i = 0; while (i < BAY.Length - 2 && t > BAY[i + 1].t) i++;
            float u = (t - BAY[i].t) / (BAY[i + 1].t - BAY[i].t);
            Vector3 P(int k, bool nhin) { k = Mathf.Clamp(k, 0, BAY.Length - 1); return nhin ? BAY[k].nhin : BAY[k].cam; }
            DatCam(CatmullRom(P(i - 1, false), P(i, false), P(i + 1, false), P(i + 2, false), u), CatmullRom(P(i - 1, true), P(i, true), P(i + 1, true), P(i + 2, true), u));
        }

        // ── quay phim: bước thời gian cố định → mọi khung đều đặn, không giật
        IEnumerator Quay(string thuMuc, float giay, int fps)
        {
            camTuDo = true;
            Directory.CreateDirectory(thuMuc);
            DatCamBay(0);
            yield return new WaitForSecondsRealtime(3);
            // dựng sẵn cỏ dọc cả đường bay
            for (float t = 0; t <= giay; t += 1) { DatCamBay(t); co.DungHet(cam.transform.position); }
            DatCamBay(0);
            for (int f = 0; f < 30; f++) yield return null;
            Time.captureFramerate = fps;
            float bd = Time.time;
            int n = Mathf.RoundToInt(giay * fps);
            for (int k = 0; k < n; k++)
            {
                DatCamBay(k / (float)fps);
                yield return new WaitForEndOfFrame();
                LuuKhung(Path.Combine(thuMuc, $"f{k:D5}.png"));
            }
            Time.captureFramerate = 0;
            yield return new WaitForSecondsRealtime(2);
            Debug.Log($"[RW] QUAY XONG {n} khung");
            Application.Quit();
        }

        // ── đo hiệu năng dọc đường bay (lặp lại), ghi JSON
        IEnumerator Do(string file, float giay)
        {
            camTuDo = true;
            var dc = ProfilerRecorder.StartNew(ProfilerCategory.Render, "Draw Calls Count");
            var bt = ProfilerRecorder.StartNew(ProfilerCategory.Render, "Batches Count");
            var sp = ProfilerRecorder.StartNew(ProfilerCategory.Render, "SetPass Calls Count");
            var tri = ProfilerRecorder.StartNew(ProfilerCategory.Render, "Triangles Count");
            var ve = ProfilerRecorder.StartNew(ProfilerCategory.Render, "Vertices Count");
            DatCamBay(0);
            yield return new WaitForSecondsRealtime(4);
            var dt = new List<float>(); long sDc = 0, sBt = 0, sSp = 0, sTri = 0, sVe = 0, mDc = 0, mTri = 0; int m = 0;
            float bd = Time.realtimeSinceStartup;
            while (Time.realtimeSinceStartup - bd < giay)
            {
                float t = (Time.realtimeSinceStartup - bd) % BAY[^1].t;
                DatCamBay(t);
                yield return null;
                dt.Add(Time.unscaledDeltaTime);
                if (dc.Valid) { sDc += dc.LastValue; mDc = System.Math.Max(mDc, dc.LastValue); }
                if (bt.Valid) sBt += bt.LastValue;
                if (sp.Valid) sSp += sp.LastValue;
                if (tri.Valid) { sTri += tri.LastValue; mTri = System.Math.Max(mTri, tri.LastValue); }
                if (ve.Valid) sVe += ve.LastValue;
                m++;
            }
            dt.Sort();
            float tb = 0; foreach (var x in dt) tb += x; tb /= dt.Count;
            float p99 = dt[Mathf.Min(dt.Count - 1, (int)(dt.Count * 0.99f))];
            var sb = new StringBuilder();
            sb.Append("{\n");
            sb.Append($"  \"chatLuong\": \"{QualitySettings.names[QualitySettings.GetQualityLevel()]}\",\n");
            sb.Append($"  \"doPhanGiai\": \"{Screen.width}x{Screen.height}\",\n");
            sb.Append($"  \"gpu\": \"{SystemInfo.graphicsDeviceName}\",\n");
            sb.Append($"  \"giay\": {giay}, \"soKhung\": {dt.Count},\n");
            sb.Append($"  \"fpsTB\": {1 / tb:F1}, \"khungTB_ms\": {tb * 1000:F2}, \"khungP99_ms\": {p99 * 1000:F2},\n");
            sb.Append($"  \"drawCallsTB\": {(m > 0 ? sDc / m : -1)}, \"drawCallsMax\": {mDc}, \"batchesTB\": {(m > 0 ? sBt / m : -1)}, \"setPassTB\": {(m > 0 ? sSp / m : -1)},\n");
            sb.Append($"  \"tamGiacTB\": {(m > 0 ? sTri / m : -1)}, \"tamGiacMax\": {mTri}, \"dinhTB\": {(m > 0 ? sVe / m : -1)},\n");
            sb.Append($"  \"boDemHopLe\": {(dc.Valid && tri.Valid ? "true" : "false")}\n}}\n");
            File.WriteAllText(file, System.Text.RegularExpressions.Regex.Replace(sb.ToString(), @"(\d),(\d)", "$1.$2"));
            Debug.Log("[RW] ĐO XONG\n" + sb);
            dc.Dispose(); bt.Dispose(); sp.Dispose(); tri.Dispose(); ve.Dispose();
            Application.Quit();
        }

        IEnumerator ChupSau(string file, float s)
        {
            yield return new WaitForSecondsRealtime(s);
            var nm = NetworkManager.Singleton;
            Debug.Log($"[RW] người chơi đang có: {(nm.IsServer ? nm.ConnectedClientsIds.Count : FindObjectsByType<NguoiChoi>(FindObjectsSortMode.None).Length)}");
            ScreenCapture.CaptureScreenshot(file);
        }
    }
}
