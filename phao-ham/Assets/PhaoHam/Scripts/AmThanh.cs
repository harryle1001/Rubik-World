using System.Collections.Generic;
using UnityEngine;

namespace PhaoHam
{
    /// <summary>Âm thanh tổng hợp hoàn toàn bằng mã (không file → APK nhẹ, không lo bản quyền).
    /// Thế giới: ban (pháo), nuoc (đạn rơi nước), trung (trúng gỗ), nay (nảy đạn), no (tàu nổ), song (sóng lặp), gio (gió lặp), go (gỗ kẽo kẹt).
    /// Giao diện: bam, luot, trungdich, ha, canhbao.
    /// Âm 3D: giảm theo khoảng cách (logarit) + xa thì ù (lọc thông thấp) + đến trễ theo tốc độ âm (× 0,382 cho đỡ “lag”).
    /// Dữ liệu được tổng hợp trên luồng phụ ngay khi khởi động (ChuanBi), nên lần phát đầu không khựng.</summary>
    public static class AmThanh
    {
        const int SR = 24000;
        static readonly Dictionary<string, AudioClip> clips = new();
        static readonly Dictionary<string, float[]> duLieu = new();
        static readonly object khoa = new();
        public static float AmLuong = 0.854f;          // âm lượng hiệu ứng (CaiDat.AmHieuUng)

        public static readonly string[] TatCaTen = { "ban", "nuoc", "trung", "nay", "no", "song", "gio", "go", "bam", "luot", "trungdich", "ha", "canhbao",
                                                             "veo", "songthan", "chuong", "ho1", "ho2", "ho3" };
        static bool daChuanBi;

        /// <summary>Tổng hợp mọi âm trên luồng phụ (gọi 1 lần khi khởi động).</summary>
        public static void ChuanBi()
        {
            if (daChuanBi || Application.isBatchMode) return;
            daChuanBi = true;
            System.Threading.Tasks.Task.Run(() =>
            {
                foreach (var ten in TatCaTen)
                {
                    bool co; lock (khoa) co = duLieu.ContainsKey(ten);
                    if (co) continue;
                    var d = Sinh(ten);
                    lock (khoa) if (!duLieu.ContainsKey(ten)) duLieu[ten] = d;
                }
            });
        }

        public static AudioClip Lay(string ten)
        {
            if (clips.TryGetValue(ten, out var c)) return c;
            float[] d; lock (khoa) duLieu.TryGetValue(ten, out d);
            d ??= Sinh(ten);
            if (d == null) { clips[ten] = null; return null; }
            c = AudioClip.Create(ten, d.Length, 1, SR, false);
            c.SetData(d, 0);
            clips[ten] = c;
            return c;
        }

        // ───────────────────────── tổng hợp
        static float Nh(System.Random r) => (float)(r.NextDouble() * 2 - 1);
        static float HeSo(float fc) => 1 - Mathf.Exp(-2 * Mathf.PI * fc / SR);
        static float F(float fc) => 2 * Mathf.Sin(Mathf.PI * Mathf.Min(fc, SR / 6.5f) / SR);   // hệ số bộ lọc trạng thái

        /// <summary>Bộ lọc trạng thái (Chamberlin): thông dải / thông thấp.</summary>
        struct Svf
        {
            float lp, bp;
            public float Bp(float x, float f, float q) { float hp = x - lp - q * bp; bp += f * hp; lp += f * bp; return bp; }
            public float Lp(float x, float f, float q) { float hp = x - lp - q * bp; bp += f * hp; lp += f * bp; return lp; }
        }

        static float[] Sinh(string ten)
        {
            var r = new System.Random(ten.Length * 7919 + ten[0] * 131 + ten[ten.Length - 1]);
            switch (ten)
            {
                case "ban": return ChuanHoa(Ban(r), 0.92f);
                case "nuoc": return ChuanHoa(Nuoc(r), 0.86f);
                case "trung": return ChuanHoa(Trung(r), 0.9f);
                case "nay": return ChuanHoa(Nay(r), 0.8f);
                case "no": return ChuanHoa(No(r), 0.95f);
                case "song": return ChuanHoa(Song(r), 0.8f, true);
                case "gio": return ChuanHoa(Gio(r), 0.7f, true);
                case "go": return ChuanHoa(Go(r), 0.75f);
                case "bam": return ChuanHoa(Bam(r), 0.5f);
                case "luot": return ChuanHoa(Luot(r), 0.45f);
                case "trungdich": return ChuanHoa(TrungDich(), 0.5f);
                case "ha": return ChuanHoa(Ha(), 0.6f);
                case "canhbao": return ChuanHoa(CanhBao(), 0.55f);
                case "veo": return ChuanHoa(Veo(r), 0.8f);
                case "songthan": return ChuanHoa(SongThan(r), 0.75f, true);
                case "chuong": return ChuanHoa(Chuong(), 0.6f);
                case "ho1": return ChuanHoa(Ho(r, 0), 0.7f);
                case "ho2": return ChuanHoa(Ho(r, 1), 0.7f);
                case "ho3": return ChuanHoa(Ho(r, 2), 0.7f);
                default: return null;
            }
        }

        static float[] ChuanHoa(float[] d, float dinh, bool lap = false)
        {
            float max = 0.0001f;
            for (int i = 0; i < d.Length; i++) max = Mathf.Max(max, Mathf.Abs(d[i]));
            float k = dinh / max;
            for (int i = 0; i < d.Length; i++) d[i] *= k;
            if (lap) return d;
            // ra 3 ms cho khỏi “tách”
            int m = Mathf.Min(72, d.Length / 4);
            for (int i = 0; i < m; i++) { float w = i / (float)m; d[d.Length - 1 - i] *= w; }
            return d;
        }

        /// <summary>Âm lặp: sinh dài hơn rồi trộn đuôi vào đầu để nối liền mạch.</summary>
        static float[] NoiVong(float[] d, int moi)
        {
            int n = d.Length - moi;
            var o = new float[n];
            System.Array.Copy(d, o, n);
            for (int i = 0; i < moi; i++) { float w = i / (float)moi; o[i] = o[i] * w + d[n + i] * (1 - w); }
            return o;
        }

        // pháo: tiếng “đét” + cú đấm trầm quét 90→38 Hz + ầm ì
        static float[] Ban(System.Random r)
        {
            int n = (int)(2.2f * SR); var d = new float[n];
            float lpC = 0, lpR = 0, ph = 0;
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR, x = Nh(r);
                lpC += HeSo(3200) * (x - lpC);
                float crack = (x - lpC) * Mathf.Exp(-t * 60) * 0.7f;
                float f = 38 + 52 * Mathf.Exp(-t * 12);
                ph += 2 * Mathf.PI * f / SR;
                float boom = Mathf.Sin(ph) * Mathf.Exp(-t * 2.6f) * (1 - Mathf.Exp(-t * 400)) * 1.3f;
                lpR += HeSo(120 + 260 * Mathf.Exp(-t * 3)) * (x - lpR);
                float rum = lpR * Mathf.Exp(-t * 1.8f) * 2.2f;
                d[i] = (float)System.Math.Tanh((crack + boom + rum) * 1.3f);
            }
            return d;
        }

        // nước: ào (thông dải 900 Hz) + “tõm” trầm + bọt sủi
        static float[] Nuoc(System.Random r)
        {
            int n = (int)(1.4f * SR); var d = new float[n];
            var s = new Svf();
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR;
                float env = (1 - Mathf.Exp(-t * 90)) * Mathf.Exp(-t * 3.2f);
                d[i] = s.Bp(Nh(r), F(900 - 400 * t), 1.4f) * env * 1.6f + Mathf.Sin(2 * Mathf.PI * 70 * t) * Mathf.Exp(-t * 10) * 0.8f;
            }
            for (int b = 0; b < 9; b++)   // bọt: tiếng “bóp” cao dần
            {
                int i0 = (int)((0.08f + (float)r.NextDouble() * 0.7f) * SR);
                float f0 = 420 + (float)r.NextDouble() * 600, a = 0.12f + (float)r.NextDouble() * 0.16f, ph = 0;
                for (int i = 0; i < SR / 10 && i0 + i < n; i++)
                {
                    float t = i / (float)SR;
                    ph += 2 * Mathf.PI * f0 * (1 + t * 4) / SR;
                    d[i0 + i] += Mathf.Sin(ph) * Mathf.Exp(-t * 26) * a;
                }
            }
            return d;
        }

        // trúng gỗ: nhiều mảnh vỡ ngắn + tiếng gõ gỗ 160/230 Hz + lách tách văng
        static float[] Trung(System.Random r)
        {
            int n = (int)(1.1f * SR); var d = new float[n];
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR;
                d[i] = (Mathf.Sin(2 * Mathf.PI * 160 * t) * 0.8f + Mathf.Sin(2 * Mathf.PI * 231 * t) * 0.5f) * Mathf.Exp(-t * 14)
                     + Mathf.Sin(2 * Mathf.PI * 58 * t) * Mathf.Exp(-t * 6) * 0.6f;
            }
            for (int k = 0; k < 7; k++)
            {
                int i0 = (int)((float)r.NextDouble() * 0.13f * SR);
                float fc = 600 + (float)r.NextDouble() * 1100, a = 0.5f + (float)r.NextDouble() * 0.5f;
                var s = new Svf();
                for (int i = 0; i < SR / 5 && i0 + i < n; i++)
                    d[i0 + i] += s.Bp(Nh(r), F(fc), 0.5f) * Mathf.Exp(-i / (float)SR * 40) * a;
            }
            for (int k = 0; k < 42; k++)   // lách tách
            {
                float tt = 0.05f + Mathf.Pow((float)r.NextDouble(), 1.6f) * 0.8f;
                int i0 = (int)(tt * SR); float a = 0.3f * (1 - tt);
                for (int i = 0; i < 48 && i0 + i < n; i++) d[i0 + i] += Nh(r) * a * (1 - i / 48f);
            }
            return d;
        }

        // nảy đạn: “keng” kim loại + rít “piuu”
        static float[] Nay(System.Random r)
        {
            int n = (int)(0.62f * SR); var d = new float[n];
            float ph = 0, lp = 0;
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR, x = Nh(r);
                lp += HeSo(2600) * (x - lp);
                float keng = ((x - lp) * Mathf.Exp(-t * 50) + (Mathf.Sin(2 * Mathf.PI * 1250 * t) + 0.7f * Mathf.Sin(2 * Mathf.PI * 1873 * t)) * Mathf.Exp(-t * 20) * 0.5f);
                float f = 500 + 2200 * Mathf.Exp(-t * 1.6f);
                ph += 2 * Mathf.PI * f / SR;
                float rit = Mathf.Sin(ph) * (1 - Mathf.Exp(-t * 60)) * Mathf.Exp(-t * 5) * 0.55f;
                d[i] = keng * 0.8f + rit;
            }
            return d;
        }

        // tàu nổ: đấm rất trầm + ầm ì dài + lách tách cháy
        static float[] No(System.Random r)
        {
            int n = (int)(3.4f * SR); var d = new float[n];
            float ph = 0, lp = 0;
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR, x = Nh(r);
                ph += 2 * Mathf.PI * (28 + 42 * Mathf.Exp(-t * 6)) / SR;
                lp += HeSo(160 + 400 * Mathf.Exp(-t * 2)) * (x - lp);
                float v = Mathf.Sin(ph) * Mathf.Exp(-t * 1.2f) * 1.4f + lp * Mathf.Exp(-t * 1.0f) * 3f;
                if (r.NextDouble() < 0.004f * Mathf.Exp(-t * 0.8f)) v += Nh(r) * 1.2f;
                d[i] = (float)System.Math.Tanh(v * 1.4f);
            }
            return d;
        }

        // sóng biển (lặp 8,4 s): tiếng nâu + nhịp vỗ 4,2 s + bọt xì
        static float[] Song(System.Random r)
        {
            int moi = SR / 4, n = (int)(8.4f * SR) + moi; var d = new float[n];
            float nau = 0, lp = 0, lpB = 0;
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR, x = Nh(r);
                nau = nau * 0.997f + x * 0.04f;
                lp += HeSo(520) * (nau - lp);
                float vo = 0.55f + 0.45f * Mathf.Sin(2 * Mathf.PI * t / 4.2f);
                lpB += HeSo(5000) * (x - lpB);
                d[i] = lp * vo * 3 + (x - lpB * 0.6f) * vo * vo * vo * 0.12f;
            }
            return NoiVong(d, moi);
        }

        // gió (lặp 10,4 s): thông dải trượt chậm + tiếng hú nhẹ
        static float[] Gio(System.Random r)
        {
            int moi = SR / 4, n = (int)(10.4f * SR) + moi; var d = new float[n];
            Svf a = new(), b = new();
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR, x = Nh(r);
                float m = 0.5f + 0.3f * Mathf.Sin(2 * Mathf.PI * t / 5.2f) + 0.2f * Mathf.Sin(2 * Mathf.PI * t / 3.4667f + 1);
                d[i] = a.Bp(x, F(260 + 620 * m), 0.9f) * (0.4f + 0.6f * m) + b.Bp(x, F(980 + 300 * m), 0.06f) * 0.05f * m * m;
            }
            return NoiVong(d, moi);
        }

        // gỗ kẽo kẹt: chuỗi xung ma sát (30→80→40 Hz) kích hai cộng hưởng gỗ
        static float[] Go(System.Random r)
        {
            int n = (int)(1.6f * SR); var d = new float[n];
            Svf a = new(), b = new();
            float pha = 0;
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR;
                float tan = 30 + 50 * Mathf.Sin(Mathf.PI * t / 1.6f) + 10 * Mathf.Sin(2 * Mathf.PI * 3 * t);
                pha += tan / SR;
                float xung = 0;
                if (pha >= 1) { pha -= 1; xung = 0.8f + (float)r.NextDouble() * 0.4f; }
                xung += Nh(r) * 0.02f;
                float env = Mathf.Sin(Mathf.PI * t / 1.6f);
                d[i] = (a.Bp(xung, F(420), 0.05f) + b.Bp(xung, F(950), 0.08f) * 0.6f) * env;
            }
            return d;
        }

        static float[] Bam(System.Random r)
        {
            int n = (int)(0.09f * SR); var d = new float[n];
            for (int i = 0; i < n; i++) { float t = i / (float)SR; d[i] = Mathf.Sin(2 * Mathf.PI * 1320 * t) * Mathf.Exp(-t * 60) + Nh(r) * Mathf.Exp(-t * 300) * 0.3f; }
            return d;
        }

        static float[] Luot(System.Random r)
        {
            int n = (int)(0.424f * SR); var d = new float[n]; var s = new Svf();
            for (int i = 0; i < n; i++) { float t = i / (float)SR, k = t / 0.424f; d[i] = s.Bp(Nh(r), F(400 + 2000 * k * k), 0.7f) * Mathf.Sin(Mathf.PI * k); }
            return d;
        }

        static float[] TrungDich()
        {
            int n = (int)(0.16f * SR); var d = new float[n];
            for (int i = 0; i < n; i++) { float t = i / (float)SR; d[i] = (Mathf.Sin(2 * Mathf.PI * 1760 * t) + 0.6f * Mathf.Sin(2 * Mathf.PI * 2637 * t)) * Mathf.Exp(-t * 30); }
            return d;
        }

        // hạ tàu: hợp âm chuông Rê trưởng
        static float[] Ha()
        {
            int n = (int)(1.3f * SR); var d = new float[n];
            float[] f = { 587.3f, 740f, 880f, 1174.7f };
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR, v = 0;
                for (int k = 0; k < f.Length; k++)
                {
                    float t0 = Mathf.Max(0, t - k * 0.06f);
                    if (t < k * 0.06f) continue;
                    v += (Mathf.Sin(2 * Mathf.PI * f[k] * t0) + 0.3f * Mathf.Sin(2 * Mathf.PI * f[k] * 2.76f * t0) * Mathf.Exp(-t0 * 6)) * Mathf.Exp(-t0 * 2.6f);
                }
                d[i] = v;
            }
            return d;
        }

        static float[] CanhBao()
        {
            int n = (int)(0.62f * SR); var d = new float[n];
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR; int nhip = (int)(t / 0.155f);
                float f = nhip % 2 == 0 ? 880 : 660, tt = t - nhip * 0.155f;
                d[i] = (Mathf.Sin(2 * Mathf.PI * f * t) + 0.25f * Mathf.Sin(2 * Mathf.PI * f * 2 * t)) * Mathf.Min(1, tt * 200) * Mathf.Exp(-tt * 14);
            }
            return d;
        }

        // đạn bay vèo qua: nhiễu thông dải trượt 1800→600 Hz + tiếng rít nhẹ, to dần rồi tắt (Doppler thật do nguồn bám viên đạn)
        static float[] Veo(System.Random r)
        {
            int n = (int)(1.0f * SR); var d = new float[n]; var s = new Svf();
            float ph = 0;
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR, k = t / 1.0f;
                float env = Mathf.Pow(Mathf.Sin(Mathf.PI * Mathf.Pow(k, 0.618f)), 2.6f);
                float fc = 1800 - 1200 * k;
                ph += 2 * Mathf.PI * (fc * 0.5f) / SR;
                d[i] = (s.Bp(Nh(r), F(fc), 0.38f) + Mathf.Sin(ph) * 0.16f) * env;
            }
            return d;
        }

        // nước rẽ dọc thân tàu (lặp 6,8 s): ào thông dải 300–900 Hz + bọt lăn tăn; to/nhỏ theo tốc độ tàu
        static float[] SongThan(System.Random r)
        {
            int moi = SR / 4, n = (int)(6.8f * SR) + moi; var d = new float[n];
            Svf a = new(), b = new();
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR, x = Nh(r);
                float m = 0.6f + 0.25f * Mathf.Sin(2 * Mathf.PI * t / 3.4f) + 0.15f * Mathf.Sin(2 * Mathf.PI * t / 1.36f);
                d[i] = a.Bp(x, F(380 + 420 * m), 0.7f) * m + b.Bp(x, F(2600), 1.2f) * 0.16f * m * m;
            }
            return NoiVong(d, moi);
        }

        // chuông máy (tay chuông buồng lái): hai tiếng “boong” họa âm chuông 1 · 2,76 · 5,4
        static float[] Chuong()
        {
            int n = (int)(1.3f * SR); var d = new float[n];
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR, v = 0;
                for (int h = 0; h < 2; h++)
                {
                    float t0 = h * 0.262f;
                    if (t < t0) continue;
                    float u = t - t0, f = 1046.5f;
                    v += (Mathf.Sin(2 * Mathf.PI * f * u) + 0.5f * Mathf.Sin(2 * Mathf.PI * f * 2.76f * u) * Mathf.Exp(-u * 4) + 0.25f * Mathf.Sin(2 * Mathf.PI * f * 5.4f * u) * Mathf.Exp(-u * 9))
                         * Mathf.Exp(-u * 3.2f) * Mathf.Min(1, u * 800);
                }
                d[i] = v;
            }
            return d;
        }

        // thủy thủ hô (tổng hợp formant, không phải giọng thật): 3 giọng lệch cao độ & thời điểm → tiếng cả đội
        // kieu 0: “Hô!” (ô) · 1: “Hây!” (a→ê) · 2: “Bắn!” (a, cụt)
        static float[] Ho(System.Random r, int kieu)
        {
            int n = (int)(0.62f * SR); var d = new float[n];
            float[] f0 = { 196, 165, 220 };
            for (int g = 0; g < 3; g++)
            {
                int i0 = (int)((float)r.NextDouble() * 0.042f * SR);
                float goc = f0[g] * (0.94f + (float)r.NextDouble() * 0.12f), ph = 0;
                Svf a = new(), b = new(), c = new();
                float dai = kieu == 2 ? 0.3f : 0.46f;
                for (int i = 0; i + i0 < n && i < dai * SR; i++)
                {
                    float t = i / (float)SR, k = t / dai;
                    // cao độ: vút lên rồi rơi (tiếng hô), rung giọng nhẹ
                    float f = goc * (1 + 0.26f * Mathf.Sin(Mathf.PI * Mathf.Min(k * 1.6f, 1)) - 0.16f * k) * (1 + 0.012f * Mathf.Sin(2 * Mathf.PI * 6.8f * t));
                    ph += f / SR; if (ph >= 1) ph -= 1;
                    float xung = (1 - 2 * ph) * 0.6f + Nh(r) * 0.05f;          // nguồn thanh quản (răng cưa) + hơi
                    float f1, f2, f3;
                    if (kieu == 0) { f1 = 470; f2 = 820; f3 = 2550; }
                    else if (kieu == 1) { f1 = Mathf.Lerp(780, 480, k); f2 = Mathf.Lerp(1250, 2050, k); f3 = 2600; }
                    else { f1 = 760; f2 = 1220; f3 = 2500; }
                    float v = a.Bp(xung, F(f1), 0.16f) + b.Bp(xung, F(f2), 0.16f) * 0.62f + c.Bp(xung, F(f3), 0.12f) * 0.26f;
                    float env = Mathf.Min(1, t * 26) * (kieu == 2 ? Mathf.Exp(-t * 6) : Mathf.Min(1, (1 - k) * 3.2f));
                    float hoi = t < 0.05f ? Nh(r) * (1 - t / 0.05f) * 0.3f : 0;   // âm “h” đầu
                    d[i0 + i] += (v + hoi) * env;
                }
            }
            return d;
        }

        // ───────────────────────── phát
        static AudioSource[] nguon;
        static AudioLowPassFilter[] locXa;
        static AudioSource nguon2D;
        static int luot;
        static readonly Dictionary<string, float> lanCuoi = new();

        static void DungNguon()
        {
            var goc = new GameObject("AmThanh");
            Object.DontDestroyOnLoad(goc);
            nguon = new AudioSource[24]; locXa = new AudioLowPassFilter[24];
            for (int i = 0; i < nguon.Length; i++)
            {
                var g = new GameObject("Nguon" + i); g.transform.SetParent(goc.transform);
                var a = g.AddComponent<AudioSource>();
                a.playOnAwake = false; a.spatialBlend = 1; a.maxDistance = 2618;
                a.rolloffMode = AudioRolloffMode.Logarithmic; a.dopplerLevel = 0; a.spread = 26;
                nguon[i] = a;
                locXa[i] = g.AddComponent<AudioLowPassFilter>();
            }
            nguon2D = goc.AddComponent<AudioSource>();
            nguon2D.playOnAwake = false; nguon2D.spatialBlend = 0;
        }

        /// <summary>Phát âm 3D tại p. co = cỡ (cỡ đạn / lớp tàu): to hơn, trầm hơn, nghe xa hơn.</summary>
        public static void Phat(string ten, Vector3 p, float co)
        {
            if (Application.isBatchMode || AmLuong <= 0.001f) return;
            // cùng một tiếng trong 40 ms thì gộp (loạt pháo nhiều nòng)
            if (lanCuoi.TryGetValue(ten, out float t) && Time.unscaledTime - t < 0.04f) return;
            var c = Lay(ten);
            if (c == null) return;
            lanCuoi[ten] = Time.unscaledTime;
            if (nguon == null || nguon[0] == null) DungNguon();

            var cam = Camera.main;
            float kc = cam != null ? Vector3.Distance(cam.transform.position, p) : 0;
            int i = luot = (luot + 1) % nguon.Length;
            var s = nguon[i];
            s.transform.position = p;
            s.clip = c;
            s.volume = AmLuong * Mathf.Clamp(0.5f + co * 0.3f, 0.3f, 1);
            s.pitch = Random.Range(0.92f, 1.08f) / Mathf.Sqrt(Mathf.Max(co, 0.3f));
            s.minDistance = 42 * Mathf.Max(co, 0.3f);
            float xa = Mathf.Clamp01(kc / 1780f);
            locXa[i].cutoffFrequency = Mathf.Lerp(22000, 900, Mathf.Sqrt(xa));   // xa nghe ù
            float tre = Mathf.Min(kc / 343f * 0.382f, 1f);
            if (tre > 0.03f) s.PlayDelayed(tre); else s.Play();
        }

        // ── nguồn bám theo vật đang bay (để Unity tự tính Doppler theo vận tốc thật)
        static AudioSource[] nguonBam;
        static readonly Transform[] bamVao = new Transform[4];
        static readonly float[] bamHet = new float[4];
        static int luotBam;

        /// <summary>Phát âm 3D bám theo một vật (đạn), Doppler nhẹ 0,618.</summary>
        public static void PhatBam(string ten, Transform t, float co)
        {
            if (Application.isBatchMode || AmLuong <= 0.001f || t == null) return;
            var c = Lay(ten);
            if (c == null) return;
            if (nguon == null || nguon[0] == null) DungNguon();
            if (nguonBam == null || nguonBam[0] == null)
            {
                nguonBam = new AudioSource[bamVao.Length];
                for (int i = 0; i < nguonBam.Length; i++)
                {
                    var g = new GameObject("NguonBam" + i); g.transform.SetParent(nguon[0].transform.parent);
                    var a = g.AddComponent<AudioSource>();
                    a.playOnAwake = false; a.spatialBlend = 1; a.dopplerLevel = 0.618f; a.maxDistance = 686;
                    a.rolloffMode = AudioRolloffMode.Logarithmic; a.minDistance = 16;
                    nguonBam[i] = a;
                }
            }
            int k = luotBam = (luotBam + 1) % nguonBam.Length;
            var s = nguonBam[k];
            bamVao[k] = t; bamHet[k] = Time.unscaledTime + c.length;
            s.transform.position = t.position;
            s.clip = c; s.volume = AmLuong * Mathf.Clamp(0.62f + co * 0.2f, 0.42f, 1);
            s.pitch = Random.Range(0.92f, 1.08f) / Mathf.Sqrt(Mathf.Max(co, 0.38f));
            s.Play();
        }

        // ── theo dõi đạn đang bay để phát tiếng “vèo” khi lướt qua gần người nghe
        struct DanBay { public Transform t; public ShipNet chu; public float co, kcTruoc; public bool daVeo; }
        static readonly List<DanBay> dans = new();

        /// <summary>Móc từ QuanLyDan.TaoDanHinh: đăng ký viên đạn hình vừa bắn.</summary>
        public static void TheoDoiDan(Transform t, ShipNet chu, float co)
        {
            if (Application.isBatchMode || t == null) return;
            if (dans.Count >= 64) dans.RemoveAt(0);
            dans.Add(new DanBay { t = t, chu = chu, co = co, kcTruoc = float.MaxValue });
            var toi = ShipNet.CuaToi;
            if (toi != null && chu != null && chu != toi && (chu.transform.position - toi.transform.position).sqrMagnitude < 1100f * 1100f)
                NhacNen.TangCuongDo(0.1f);
        }

        /// <summary>Gọi mỗi khung hình (NhacNen.Update): tiếng vèo + cho nguồn bám đi theo vật. Không cấp phát.</summary>
        public static void CapNhat()
        {
            var cam = Camera.main;
            if (cam != null)
            {
                Vector3 nghe = cam.transform.position;
                var toi = ShipNet.CuaToi;
                for (int i = dans.Count - 1; i >= 0; i--)
                {
                    var d = dans[i];
                    if (d.t == null || !d.t.gameObject.activeSelf) { dans.RemoveAt(i); continue; }
                    float kc = Vector3.Distance(d.t.position, nghe);
                    float banKinh = 110 * Mathf.Sqrt(Mathf.Max(d.co, 0.38f));
                    if (!d.daVeo && kc < banKinh && kc < d.kcTruoc && (toi == null || d.chu != toi))
                    {
                        d.daVeo = true;
                        PhatBam("veo", d.t, d.co);
                        NhacNen.TangCuongDo(0.16f);
                    }
                    d.kcTruoc = kc;
                    dans[i] = d;
                }
            }
            if (nguonBam == null) return;
            float now = Time.unscaledTime;
            for (int k = 0; k < nguonBam.Length; k++)
            {
                var t = bamVao[k];
                if (t == null) continue;
                if (now > bamHet[k] || !t.gameObject.activeInHierarchy) { bamVao[k] = null; continue; }
                nguonBam[k].transform.position = t.position;
            }
        }

        /// <summary>Âm giao diện (2D, không vị trí).</summary>
        public static void PhatGiaoDien(string ten, float am = 1)
        {
            if (Application.isBatchMode || AmLuong <= 0.001f) return;
            var c = Lay(ten);
            if (c == null) return;
            if (nguon == null || nguon[0] == null) DungNguon();
            nguon2D.PlayOneShot(c, AmLuong * am);
        }
    }
}
