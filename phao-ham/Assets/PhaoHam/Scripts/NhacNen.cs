using System.Threading.Tasks;
using UnityEngine;

namespace PhaoHam
{
    /// <summary>Nhạc nền + âm môi trường, soạn và tổng hợp hoàn toàn bằng mã (không file, không lo bản quyền).
    /// · Cảng: điệu hò biển 6/8, Rê dorian — đàn hạc gảy, sáo, đệm hợp âm, trống bodhrán.
    /// · Trận: 4/4 nhịp 132, Rê thứ — 2 lớp chạy khớp nhịp: NỀN (đệm, bass, ostinato) luôn có; MẠNH (trống trận, kèn đồng)
    ///   to dần theo CƯỜNG ĐỘ giao tranh (địch gần, đạn bay qua, trúng/bị trúng, hạ tàu) rồi lắng xuống.
    /// Chuyển mượt 1,618 s (công suất bằng nhau); mở cài đặt thì nhạc nhỏ xuống 38,2%.
    /// Môi trường: gió trên buồm + nước rẽ thân tàu to theo tốc độ, gỗ kẽo kẹt, chuông máy khi đổi số, thủy thủ hô khi khai hỏa.</summary>
    public class NhacNen : MonoBehaviour
    {
        public static NhacNen I;
        const int SR = 22050;

        AudioSource nhacCang, tranNen, tranManh, gio, nuocThan, bien;
        Task<float[]> soanCang; Task<float[][]> soanTran;
        bool trongTran, daChayTran;
        float xf, giam = 1, giamHT = 1, nhipGo = 6.8f, timBien, hetHo;
        static float cuongDo, cuongDoMuot;
        sbyte gaTruoc = -9; ShipNet toiTruoc;
        readonly bool[] sanTruoc = new bool[16];

        void Awake()
        {
            I = this;
            if (Application.isBatchMode) { enabled = false; return; }
            AmThanh.ChuanBi();
            nhacCang = TaoNguon("NhacCang"); tranNen = TaoNguon("TranNen"); tranManh = TaoNguon("TranManh");
            gio = TaoNguon("Gio"); gio.clip = AmThanh.Lay("gio"); gio.Play();
            nuocThan = TaoNguon("NuocThan"); nuocThan.clip = AmThanh.Lay("songthan"); nuocThan.Play();
            soanCang = Task.Run(() => SoanCang());
            soanTran = Task.Run(() => SoanTran());
        }

        AudioSource TaoNguon(string ten)
        {
            var g = new GameObject(ten); g.transform.SetParent(transform, false);
            var a = g.AddComponent<AudioSource>();
            a.playOnAwake = false; a.loop = true; a.spatialBlend = 0; a.volume = 0; a.priority = 0;
            return a;
        }

        /// <summary>true: nhạc trận · false: nhạc cảng.</summary>
        public void ChuyenSang(bool tran) { trongTran = tran; if (!tran) cuongDo = 0; }

        /// <summary>Mở menu cài đặt: nhạc nhỏ xuống.</summary>
        public void Giam(bool g) => giam = g ? 0.382f : 1;

        public void CapNhatAmLuong() { /* đọc trực tiếp CaiDat mỗi khung hình */ }

        /// <summary>Đẩy cường độ giao tranh lên (0…1). Gọi từ HUD/âm thanh: trúng đích +0,262, bị trúng +0,382, hạ tàu +0,618…</summary>
        public static void TangCuongDo(float x) => cuongDo = Mathf.Min(1, cuongDo + x);
        public static float CuongDo => cuongDoMuot;

        /// <summary>Thủy thủ hô (hạ tàu, khai hỏa…). Có nghỉ 2,618 s để không ồn.</summary>
        public void Ho(int kieu = -1)
        {
            var toi = ShipNet.CuaToi;
            if (toi == null || Time.unscaledTime < hetHo) return;
            hetHo = Time.unscaledTime + 2.618f;
            int k = kieu >= 0 ? kieu : Random.Range(0, 3);
            AmThanh.Phat(k == 0 ? "ho1" : k == 1 ? "ho2" : "ho3", toi.transform.position + Vector3.up * toi.S.fb * 2, 0.618f);
        }

        void Update()
        {
            NapXong(soanCang, nhacCang, "NhacCang");
            NapTran();
            AmThanh.CapNhat();

            float dt = Time.unscaledDeltaTime;
            xf = Mathf.MoveTowards(xf, trongTran ? 1 : 0, dt / 1.618f);
            giamHT = Mathf.MoveTowards(giamHT, giam, dt / 0.262f);

            // cường độ: nền theo khoảng cách địch gần nhất, cộng dồn sự kiện, lắng 0,1/s; lên nhanh (0,262 s), xuống chậm (2,618 s)
            var toi = ShipNet.CuaToi;
            float nen = 0.16f;
            if (trongTran && toi != null && toi.IsSpawned && !toi.chim.Value)
            {
                float gan = float.MaxValue; var p = toi.transform.position;
                foreach (var s in ShipNet.TatCa)
                    if (s != null && s != toi && !s.chim.Value && s.doi.Value != toi.doi.Value) gan = Mathf.Min(gan, (s.transform.position - p).sqrMagnitude);
                gan = Mathf.Sqrt(gan);
                nen = gan < 1100 ? 0.618f : gan < 2200 ? 0.382f : 0.16f;
                if (toi.TiLeMau < 0.382f) nen = Mathf.Max(nen, 0.618f);
            }
            cuongDo = Mathf.Max(nen, cuongDo - dt * 0.1f);
            cuongDoMuot = Mathf.MoveTowards(cuongDoMuot, cuongDo, dt / (cuongDo > cuongDoMuot ? 0.262f : 2.618f));

            float v = CaiDat.AmNhac * giamHT * 0.618f;
            DatAm(nhacCang, v * Mathf.Cos(xf * Mathf.PI * 0.5f));
            float vt = v * Mathf.Sin(xf * Mathf.PI * 0.5f);
            if (tranNen.clip != null) { tranNen.volume = vt * (1 - 0.236f * cuongDoMuot); tranManh.volume = vt * cuongDoMuot; }

            float hu = CaiDat.AmHieuUng;
            float nhanh = 0;
            if (trongTran && toi != null && toi.IsSpawned && !toi.chim.Value && toi.S != null)
                nhanh = Mathf.Clamp01(Mathf.Abs(toi.tocDoNV.Value) / Mathf.Max(toi.S.tocDo, 1));
            // gió trên buồm & nước rẽ thân tàu theo tốc độ
            gio.volume = hu * (trongTran ? 0.062f + 0.16f * nhanh : 0.09f);
            gio.pitch = 0.92f + 0.16f * nhanh;
            nuocThan.volume = hu * 0.3f * nhanh * nhanh;
            nuocThan.pitch = 0.86f + 0.26f * nhanh;
            // tiếng sóng do TheGioi tạo (GameObject "Bien") — chỉnh theo âm lượng hiệu ứng, không sửa file của phiên đồ họa
            if (bien == null && Time.unscaledTime > timBien)
            {
                timBien = Time.unscaledTime + 1.618f;
                var b = GameObject.Find("Bien");
                if (b != null) bien = b.GetComponent<AudioSource>();
            }
            if (bien != null) bien.volume = 0.19f * hu;

            if (!trongTran || toi == null || !toi.IsSpawned || toi.chim.Value || toi.S == null || hu <= 0.01f) { toiTruoc = null; return; }
            if (toi != toiTruoc) { toiTruoc = toi; gaTruoc = -9; for (int i = 0; i < sanTruoc.Length; i++) sanTruoc[i] = false; }

            // gỗ kẽo kẹt: nhanh tàu thì kêu nhiều hơn
            nhipGo -= Time.deltaTime * (0.618f + nhanh);
            if (nhipGo <= 0)
            {
                nhipGo = Random.Range(4.2f, 11f);
                AmThanh.Phat("go", toi.transform.position + Vector3.up * toi.S.fb, toi.S.coDan * 0.618f);
            }
            // chuông máy khi đổi số (tay chuông buồng lái)
            var dk = DieuKhien.I;
            if (dk != null)
            {
                if (gaTruoc != -9 && dk.ga != gaTruoc) AmThanh.PhatGiaoDien("chuong", 0.42f);
                gaTruoc = dk.ga;
            }
            // khai hỏa: một khẩu vừa từ sẵn sàng nhảy về nạp → đôi khi thủy thủ hô
            bool ban = false;
            for (int i = 0; i < toi.thaps.Count && i < sanTruoc.Length; i++)
            {
                var th = toi.thaps[i];
                if (sanTruoc[i] && th.nap > toi.S.napDan * 0.9f) ban = true;
                sanTruoc[i] = th.nap <= 0;
            }
            if (ban) { TangCuongDo(0.1f); if (Random.value < 0.382f) Ho(); }
        }

        static void DatAm(AudioSource a, float v)
        {
            if (a.clip == null) return;
            a.volume = v;
            // gần như tắt thì tạm dừng cho đỡ tốn CPU trộn âm
            if (v < 0.0005f) { if (a.isPlaying) a.Pause(); }
            else if (!a.isPlaying) { a.UnPause(); if (!a.isPlaying) a.Play(); }
        }

        static void NapXong(Task<float[]> t, AudioSource a, string ten)
        {
            if (t == null || a.clip != null || !t.IsCompleted) return;
            if (t.IsFaulted || t.Result == null) { Debug.LogWarning("[PH] soạn nhạc lỗi: " + t.Exception?.GetBaseException().Message); a.clip = AudioClip.Create(ten, SR, 1, SR, false); return; }
            a.clip = TaoClip(ten, t.Result);
        }

        static AudioClip TaoClip(string ten, float[] d)
        {
            var c = AudioClip.Create(ten, d.Length, 1, SR, false);
            c.SetData(d, 0);
            return c;
        }

        /// <summary>Hai lớp nhạc trận bắt đầu cùng một thời điểm DSP và không bao giờ tạm dừng riêng → luôn khớp nhịp.</summary>
        void NapTran()
        {
            if (daChayTran || soanTran == null || !soanTran.IsCompleted) return;
            daChayTran = true;
            if (soanTran.IsFaulted || soanTran.Result == null) { Debug.LogWarning("[PH] soạn nhạc trận lỗi: " + soanTran.Exception?.GetBaseException().Message); return; }
            tranNen.clip = TaoClip("TranNen", soanTran.Result[0]);
            tranManh.clip = TaoClip("TranManh", soanTran.Result[1]);
            double t0 = AudioSettings.dspTime + 0.1;
            tranNen.PlayScheduled(t0); tranManh.PlayScheduled(t0);
        }

        // ───────────────────────── nhạc cụ (ghi vòng: chỗ tràn cuối bài quấn về đầu → lặp liền mạch)
        static float Mt(int m) => 440f * Mathf.Pow(2, (m - 69) / 12f);
        static float Nh(System.Random r) => (float)(r.NextDouble() * 2 - 1);
        static void Cong(float[] b, int i, float v) { int n = b.Length; b[((i % n) + n) % n] += v; }

        /// <summary>Đàn gảy (Karplus–Strong).</summary>
        static void Gay(float[] b, double t0, int m, float dai, float am, System.Random r, float tat = 0.996f)
        {
            int i0 = (int)(t0 * SR), len = (int)(dai * SR), p = Mathf.Max(2, (int)(SR / Mt(m)));
            var o = new float[p];
            for (int k = 0; k < p; k++) o[k] = Nh(r);
            int id = 0;
            for (int i = 0; i < len; i++)
            {
                float v = o[id]; int nx = id + 1 == p ? 0 : id + 1;
                o[id] = tat * 0.5f * (v + o[nx]); id = nx;
                float env = i > len - 400 ? (len - i) / 400f : 1;
                Cong(b, i0 + i, v * am * env);
            }
        }

        /// <summary>Đệm hợp âm êm (2 giọng lệch nhẹ, vào chậm).</summary>
        static void Dem(float[] b, double t0, int[] nots, float dai, float am)
        {
            int i0 = (int)(t0 * SR), len = (int)(dai * SR);
            float vao = 0.42f * SR, ra = 0.62f * SR;
            foreach (int m in nots)
            {
                float f = Mt(m);
                for (int i = 0; i < len; i++)
                {
                    float t = i / (float)SR;
                    float env = Mathf.Min(1, i / vao) * Mathf.Min(1, (len - i) / ra);
                    float w1 = 2 * Mathf.PI * f * 1.003f * t, w2 = 2 * Mathf.PI * f * 0.997f * t;
                    Cong(b, i0 + i, (Mathf.Sin(w1) + Mathf.Sin(w2) + 0.35f * Mathf.Sin(2 * w1)) * am * env);
                }
            }
        }

        static void Tram(float[] b, double t0, int m, float dai, float am)
        {
            int i0 = (int)(t0 * SR), len = (int)(dai * SR); float f = Mt(m);
            for (int i = 0; i < len; i++)
            {
                float t = i / (float)SR, w = 2 * Mathf.PI * f * t;
                float env = Mathf.Min(1, t * 200) * Mathf.Exp(-t * 3.2f) * Mathf.Min(1, (len - i) / 300f);
                Cong(b, i0 + i, (Mathf.Sin(w) + 0.3f * Mathf.Sin(2 * w)) * am * env);
            }
        }

        /// <summary>Giai điệu: sáo (menu) hoặc kèn đồng (trận) — cộng họa âm, rung giọng sau 0,16 s.</summary>
        static void Giai(float[] b, double t0, int m, float dai, float am, bool ken, System.Random r)
        {
            int i0 = (int)(t0 * SR), len = (int)(dai * SR); float f = Mt(m), ph = 0;
            int soHoa = ken ? 7 : 2;
            for (int i = 0; i < len; i++)
            {
                float t = i / (float)SR;
                float rung = 1 + (t > 0.16f ? 0.005f * Mathf.Sin(2 * Mathf.PI * 5.2f * t) : 0);
                ph += 2 * Mathf.PI * f * rung / SR;
                float env = Mathf.Min(1, t * (ken ? 26 : 16)) * Mathf.Min(1, (len - i) / (0.12f * SR));
                float v = 0;
                for (int k = 1; k <= soHoa; k++) v += Mathf.Sin(ph * k) / k * (ken ? Mathf.Pow(env, k * 0.5f) : (k == 1 ? 1 : 0.16f));
                if (!ken) v += Nh(r) * 0.03f * env;   // hơi thở
                Cong(b, i0 + i, v * am * env);
            }
        }

        static void Trong(float[] b, double t0, float am, float fDau, float fCuoi, float tat)
        {
            int i0 = (int)(t0 * SR), len = (int)(0.42f * SR); float ph = 0;
            for (int i = 0; i < len; i++)
            {
                float t = i / (float)SR;
                ph += 2 * Mathf.PI * (fCuoi + (fDau - fCuoi) * Mathf.Exp(-t * 30)) / SR;
                Cong(b, i0 + i, Mathf.Sin(ph) * Mathf.Exp(-t * tat) * am);
            }
        }

        static void Nhieu(float[] b, double t0, float am, float tat, float dai, float thanh, System.Random r)
        {
            int i0 = (int)(t0 * SR), len = (int)(dai * SR); float lp = 0;
            for (int i = 0; i < len; i++)
            {
                float t = i / (float)SR, x = Nh(r);
                lp += 0.5f * (x - lp);
                Cong(b, i0 + i, ((x - lp) * Mathf.Exp(-t * tat) + (thanh > 0 ? Mathf.Sin(2 * Mathf.PI * thanh * t) * Mathf.Exp(-t * 20) * 0.5f : 0)) * am);
            }
        }

        static float[] Xong(float[] b, float dinh)
        {
            float max = 0.0001f;
            for (int i = 0; i < b.Length; i++) max = Mathf.Max(max, Mathf.Abs(b[i]));
            for (int i = 0; i < b.Length; i++) b[i] = (float)System.Math.Tanh(b[i] / max * 1.2f) * dinh;
            return b;
        }

        static int[] HopAm(int goc, bool thu) => new[] { goc, goc + (thu ? 3 : 4), goc + 7 };

        // ───────────────────────── bài cảng: 6/8, móc đơn 0,32 s, 16 ô nhịp
        static float[] SoanCang()
        {
            var r = new System.Random(1618);
            const float m8 = 0.32f; const int moiO = 6;
            float o = m8 * moiO;
            var b = new float[(int)(o * 16 * SR)];
            // Dm C Dm Am | Dm C G Dm | F C G Dm | F C Am Dm
            int[] goc = { 50, 48, 50, 45, 50, 48, 43, 50, 41, 48, 43, 50, 41, 48, 45, 50 };
            bool[] thu = { true, false, true, true, true, false, false, true, false, false, false, true, false, false, true, true };
            for (int k = 0; k < 16; k++)
            {
                double t0 = k * o;
                var ha = HopAm(goc[k], thu[k]);
                Dem(b, t0, new[] { ha[0] + 12, ha[1] + 12, ha[2] + 12 }, o + 0.3f, 0.05f);
                Tram(b, t0, goc[k] - 12, m8 * 2.6f, 0.42f);
                Tram(b, t0 + 3 * m8, goc[k] - 12 + 7, m8 * 2.2f, 0.3f);
                int[] arp = { ha[0] + 12, ha[1] + 12, ha[2] + 12, ha[0] + 24, ha[2] + 12, ha[1] + 12 };
                for (int j = 0; j < moiO; j++) Gay(b, t0 + j * m8, arp[j], 1.2f, j == 0 ? 0.3f : 0.2f, r);
                Trong(b, t0, 0.5f, 110, 62, 9);
                Trong(b, t0 + 3 * m8, 0.32f, 100, 60, 10);
                Trong(b, t0 + 5 * m8, 0.16f, 120, 70, 14);
                for (int j = 0; j < moiO; j++) Nhieu(b, t0 + j * m8, j % 3 == 0 ? 0.06f : 0.035f, 45, 0.12f, 0, r);
            }
            // sáo: 3 câu từ ô 4 (ô nhịp, nốt, độ dài theo móc đơn)
            int[,] giai =
            {
                {4,74,3},{4,72,1},{4,69,2}, {5,67,3},{5,64,3}, {6,62,2},{6,64,1},{6,65,2},{6,67,1}, {7,69,6},
                {8,69,2},{8,72,1},{8,69,3}, {9,67,3},{9,64,3}, {10,71,2},{10,69,1},{10,67,3}, {11,69,3},{11,74,3},
                {12,72,2},{12,74,1},{12,77,3}, {13,76,3},{13,72,3}, {14,69,2},{14,72,1},{14,76,3}, {15,74,6},
            };
            int[] viTri = new int[16];
            for (int i = 0; i < giai.GetLength(0); i++)
            {
                int oNhip = giai[i, 0], dai = giai[i, 2];
                Giai(b, oNhip * o + viTri[oNhip] * m8, giai[i, 1], dai * m8 * 0.96f, 0.16f, false, r);
                viTri[oNhip] += dai;
            }
            return Xong(b, 0.8f);
        }

        // ───────────────────────── bài trận: 4/4 nhịp 132, 16 ô nhịp — trả về [NỀN, MẠNH] cùng độ dài
        static float[][] SoanTran()
        {
            var r = new System.Random(2618);
            const float m8 = 60f / 132f / 2f; const int moiO = 8;
            float o = m8 * moiO;
            var b = new float[(int)(o * 16 * SR)];     // nền
            var m = new float[b.Length];                  // mạnh
            // Dm Dm Bb C | Dm Dm Bb A | F C Dm Bb | Gm Bb A A
            int[] goc = { 50, 50, 46, 48, 50, 50, 46, 45, 41, 48, 50, 46, 43, 46, 45, 45 };
            bool[] thu = { true, true, false, false, true, true, false, false, false, false, true, false, true, false, false, false };
            for (int k = 0; k < 16; k++)
            {
                double t0 = k * o;
                var ha = HopAm(goc[k], thu[k]);
                Dem(b, t0, new[] { ha[0], ha[1] + 12, ha[2] }, o + 0.2f, 0.032f);
                for (int j = 0; j < moiO; j++) Tram(b, t0 + j * m8, goc[k] - 24 + (j % 2 == 1 ? 12 : 0), m8 * 0.9f, 0.34f);
                int[] ost = { ha[0] + 12, ha[2] + 12, ha[0] + 24, ha[2] + 12 };
                for (int j = 0; j < moiO * 2; j++) if (j % 4 != 1) Gay(b, t0 + j * m8 * 0.5f, ost[j % 4], 0.5f, 0.12f, r, 0.99f);
                // trống: kick 1, (và-của-2), 3 · snare 2, 4 · hi-hat mỗi móc đơn · dồn trống ô cuối mỗi câu
                Trong(b, t0, 0.42f, 120, 50, 8);                                            // nền: nhịp đập nhẹ đầu ô
                for (int j = 0; j < moiO; j++) Nhieu(b, t0 + j * m8, j % 2 == 0 ? 0.05f : 0.032f, 60, 0.08f, 0, r);
                Trong(m, t0, 0.9f, 140, 46, 7); Trong(m, t0 + 3 * m8, 0.9f, 140, 46, 7); Trong(m, t0 + 4 * m8, 0.9f, 140, 46, 7);
                Nhieu(m, t0 + 2 * m8, 0.42f, 16, 0.3f, 190, r); Nhieu(m, t0 + 6 * m8, 0.42f, 16, 0.3f, 190, r);
                if (k % 4 == 3) for (int j = 4; j < 8; j++) Trong(m, t0 + j * m8, 0.5f, 200 - j * 18, 90 - j * 6, 8);
            }
            int[,] giai =
            {
                {4,69,3},{4,69,1},{4,74,4}, {5,72,2},{5,69,2},{5,65,4}, {6,65,3},{6,67,1},{6,70,4}, {7,69,6},{7,73,2},
                {8,72,3},{8,69,1},{8,65,4}, {9,67,3},{9,72,1},{9,72,4}, {10,74,3},{10,72,1},{10,69,4}, {11,70,3},{11,69,1},{11,65,4},
                {12,67,3},{12,70,1},{12,74,4}, {13,74,3},{13,77,1},{13,74,4}, {14,76,4},{14,73,4}, {15,69,8},
            };
            int[] viTri = new int[16];
            for (int i = 0; i < giai.GetLength(0); i++)
            {
                int oNhip = giai[i, 0], dai = giai[i, 2];
                Giai(m, oNhip * o + viTri[oNhip] * m8, giai[i, 1] - 12, dai * m8 * 0.92f, 0.13f, true, r);
                viTri[oNhip] += dai;
            }
            // chuẩn hóa chung (tổng hai lớp không vượt 0,8) rồi nén mềm từng lớp
            float max = 0.0001f;
            for (int i = 0; i < b.Length; i++) max = Mathf.Max(max, Mathf.Abs(b[i] + m[i]));
            for (int i = 0; i < b.Length; i++) { b[i] = (float)System.Math.Tanh(b[i] / max * 1.2f) * 0.8f; m[i] = (float)System.Math.Tanh(m[i] / max * 1.2f) * 0.8f; }
            return new[] { b, m };
        }
    }
}
