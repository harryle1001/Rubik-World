using System.Collections.Generic;
using UnityEngine;

namespace PhaoHam
{
    /// <summary>Trang trí theo kiểu đảo — CHỈ hình ảnh, chỉ dựng trên máy có màn hình (máy chủ batchmode bỏ qua).
    /// Mọi thứ gộp vào lưới trang trí sẵn có của đảo (gần/vừa/xa) → không thêm draw call.
    /// Thiết kế riêng cho Pháo Hạm, dựng bằng mã: hải đăng sọc đỏ trắng, xác tàu buồm mắc cạn, cầu tàu gỗ + chòi,
    /// lều ngư dân trên cọc + giàn phơi lưới, thuyền nan, phao, cây tán rộng (có cây hoa đỏ), hoa, san hô, rong, đá ngầm.
    /// Số đo theo φ (0,382 · 0,618 · 1,618 · 2,618 · 4,2 · 6,8 · 11 · 16 · 26 m).</summary>
    public partial class TheGioi
    {
        static readonly Color GoSang = new(0.62f, 0.46f, 0.3f), GoToi = new(0.36f, 0.26f, 0.18f), GoMuc = new(0.46f, 0.4f, 0.32f),
            Rom = new(0.86f, 0.72f, 0.42f), RomToi = new(0.66f, 0.52f, 0.3f), TrangVoi = new(0.97f, 0.95f, 0.9f), DoGach = new(0.86f, 0.24f, 0.2f),
            SatToi = new(0.2f, 0.2f, 0.22f);

        void TrangTriKieu(KieuDao kieu, Vector3 tam, float r, System.Func<float, float, Vector3> diem,
            List<(Vector3 goc, float cao, float bk, float xoay, float nghieng)> cots,
            LuoiMau full, LuoiMau vua, LuoiMau tho, System.Random rr, bool dt)
        {
            float Ng() => (float)rr.NextDouble();
            int thuTu = demKieu[(int)kieu]++;
            // hướng nhìn ra giữa bản đồ — nơi người chơi giao chiến nhiều nhất, điểm nhấn quay về phía đó
            float aTam = Mathf.Atan2(-tam.z, -tam.x);

            // ── điểm nhấn
            switch (kieu)
            {
                case KieuDao.VachDa:
                    if (thuTu % 2 == 0)
                    {
                        var gp = diem(0.38f, aTam);
                        float huong = -aTam * Mathf.Rad2Deg + 90;
                        if (!KhoDao.VeCao(full, "Dao_HaiDang", thuTu / 2, gp, aTam, 26) || !KhoDao.VeCao(vua, "Dao_HaiDang", thuTu / 2, gp, aTam, 26))
                        { HaiDang(full, gp, huong, true); HaiDang(vua, gp, huong, true); }
                        var den = HaiDang(tho, gp, huong, false);
                        denHaiDang.Add(tam + den);
                    }
                    else LeuNguDan(full, vua, diem, aTam + 0.42f, rr);   // lều dưới chân vách
                    break;
                case KieuDao.CatDua:
                    switch (thuTu % 3)
                    {
                        case 0: XacTau(full, vua, diem, aTam + 0.62f); break;
                        case 1: CauTau(full, vua, diem, aTam, rr); break;
                        default: LeuNguDan(full, vua, diem, aTam - 0.26f, rr); break;
                    }
                    break;
                case KieuDao.SanHoVong:
                {
                    LeuNguDan(full, vua, diem, aTam, rr);
                    // thuyền nan neo giữa phá
                    var p = diem(0.16f, aTam + 1.6f); p.y = 0.16f;
                    Thuyen(full, p, Ng() * 360, 4.2f, new Color(0.22f, 0.56f, 0.86f), true);
                    Thuyen(vua, p, 0, 4.2f, new Color(0.22f, 0.56f, 0.86f), false);
                    break;
                }
                case KieuDao.DaNhon:
                {
                    // đỉnh cột đá: chòm cỏ + bụi, cột cao nhất có một cây dừa đơn độc
                    float caoNhat = 0; int iCao = -1;
                    for (int i = 0; i < cots.Count; i++) if (cots[i].cao > caoNhat) { caoNhat = cots[i].cao; iCao = i; }
                    for (int i = 0; i < cots.Count; i++)
                    {
                        var ct = cots[i];
                        Vector3 dinh = DinhCot(ct.goc, ct.cao, ct.xoay, ct.nghieng);
                        float rDinh = ct.bk * 0.382f;
                        Bui(full, dinh + Vector3.down * 0.3f, rDinh * 0.618f, rr);
                        Bui(vua, dinh + Vector3.down * 0.3f, rDinh * 0.618f, rr);
                        for (int k = 0; k < 4; k++)
                        {
                            float a = Ng() * Mathf.PI * 2;
                            BuiCo(full, dinh + new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a)) * rDinh * 0.62f + Vector3.down * 0.1f, rr);
                        }
                        if (i == iCao)
                        {
                            float xoay = Ng() * 6.28f;
                            CayDua(full, dinh + Vector3.down * 0.4f, 8.5f, xoay, 0.42f, 7, Ng(), true);
                            CayDua(vua, dinh + Vector3.down * 0.4f, 8.5f, xoay, 0.42f, 7, 0.5f, true);
                            CayDua(tho, dinh + Vector3.down * 0.4f, 8.5f, xoay, 0.42f, 5, 0.5f, false);
                        }
                    }
                    break;
                }
            }

            // ── cây tán rộng (bàng biển / phượng đỏ) trên phần đất cao
            int soTan = kieu switch { KieuDao.VachDa => (int)(r / 16), KieuDao.CatDua => (int)(r / 42), KieuDao.DaNhon => 1, _ => 0 };
            for (int c = 0; c < soTan; c++)
            {
                float a = Ng() * Mathf.PI * 2, u = kieu == KieuDao.VachDa ? 0.06f + Ng() * 0.38f : 0.16f + Ng() * 0.42f;
                var p = diem(u, a);
                if (p.y < 3.6f) continue;
                float cao = 6.8f + Ng() * 4.2f;
                bool phuong = Ng() < 0.26f;
                int seed = rr.Next();
                CayTan(full, p + Vector3.down * 0.3f, cao, phuong, new System.Random(seed), true);
                CayTan(vua, p + Vector3.down * 0.3f, cao, phuong, new System.Random(seed), true);
                CayTan(tho, p + Vector3.down * 0.3f, cao, phuong, new System.Random(seed), false);
            }

            // ── hoa nhiệt đới trong cỏ (chỉ lưới gần)
            int soHoa = (int)(r * (dt ? 0.236f : 0.618f)) * (kieu == KieuDao.CatDua ? 2 : 1);
            for (int c = 0; c < soHoa; c++)
            {
                var p = diem(0.1f + Ng() * 0.6f, Ng() * Mathf.PI * 2);
                if (p.y > 3.8f) Hoa(full, p, rr);
            }

            // ── đá ngầm nhô lên ngoài mép bãi (bọt nước tự bám quanh nhờ shader nước đọc độ sâu)
            int soNgam = 2 + (int)(r / 26);
            for (int c = 0; c < soNgam; c++)
            {
                var p = diem(0.88f + Ng() * 0.1f, Ng() * Mathf.PI * 2);
                float co = 1.6f + Ng() * 1.6f;
                p.y = -co * 0.38f + Ng() * 0.62f;
                TangDa(full, p, co, rr);
                TangDa(vua, p, co, rr);
            }

            // ── dưới nước nông: san hô + rong (PC: nước khúc xạ thấy đáy · điện thoại nước đục nên bỏ)
            if (!dt)
            {
                int soSanHo = (int)(r / 4.2f);
                for (int c = 0; c < soSanHo; c++)
                {
                    var p = diem(0.8f + Ng() * 0.14f, Ng() * Mathf.PI * 2);
                    if (p.y > -0.62f || p.y < -4.2f) continue;
                    if (Ng() < 0.618f) SanHo(full, p, rr); else Rong(full, p, rr);
                }
                if (kieu == KieuDao.SanHoVong)
                    for (int c = 0; c < (int)(r / 1.618f); c++)
                    {
                        var p = diem(Ng() * 0.4f, Ng() * Mathf.PI * 2);
                        if (Ng() < 0.786f) SanHo(full, p, rr); else Rong(full, p, rr);
                    }
            }
        }

        // ═════════════ cột đá (có va chạm — dùng cho cả lưới va chạm lẫn lưới hình)

        static Vector3 DinhCot(Vector3 g, float cao, float xoay, float nghieng)
            => g + Vector3.up * cao + new Vector3(Mathf.Cos(xoay), 0, Mathf.Sin(xoay)) * nghieng * cao;

        /// <summary>Cột đá đứng giữa biển: nhiều đốt thắt/phình, hơi nghiêng, đỉnh bằng. Bán kính chỉ phụ thuộc t (không ngẫu nhiên)
        /// nên lưới va chạm (ít đốt) và lưới hình (nhiều đốt) khớp nhau.</summary>
        static void CotDa(LuoiMau lm, Vector3 g, float cao, float bk, float xoay, float nghieng, int doan, int canh)
        {
            Vector3 lech = new Vector3(Mathf.Cos(xoay), 0, Mathf.Sin(xoay)) * nghieng * cao;
            Vector3 P(float t) => g + Vector3.up * (t * (cao + 2.6f) - 2.6f) + lech * t * t;
            float R(float t) => bk * (1 - 0.618f * t) * (1 + 0.13f * Mathf.Sin(t * 7.7f + xoay * 3));
            for (int s = 0; s < doan; s++)
            {
                float t0 = s / (float)doan, t1 = (s + 1) / (float)doan;
                lm.Lang(P(t0), P(t1), R(t0), R(t1), canh, Da);
            }
        }

        // ═════════════ hải đăng

        /// <summary>Hải đăng sọc đỏ trắng cao 26 m trên nền đá, ban công, phòng đèn kính, mái đỏ; nhà người gác bên cạnh.
        /// Trả về vị trí đèn (cục bộ của đảo).</summary>
        static Vector3 HaiDang(LuoiMau lm, Vector3 g, float huong, bool chiTiet)
        {
            int canh = chiTiet ? 10 : 6;
            Vector3 up = Vector3.up, p = g + up * -0.6f;
            lm.lay = 0;
            lm.Lang(p, p + up * 2.6f, 4.2f, 3.8f, canh, new Color(0.7f, 0.68f, 0.64f));     // nền đá
            const float H = 26; const int Bang = 6;
            for (int b = 0; b < Bang; b++)
            {
                float y0 = 2.6f + H * b / Bang, y1 = 2.6f + H * (b + 1) / Bang;
                float r0 = Mathf.Lerp(3.2f, 2.0f, b / (float)Bang), r1 = Mathf.Lerp(3.2f, 2.0f, (b + 1) / (float)Bang);
                lm.Lang(p + up * y0, p + up * y1, r0, r1, canh, b % 2 == 0 ? TrangVoi : DoGach);
            }
            float top = 2.6f + H;
            lm.Lang(p + up * top, p + up * (top + 0.42f), 3.0f, 3.0f, canh, SatToi);           // ban công
            if (chiTiet)
                for (int k = 0; k < 12; k++)
                {   // lan can: 12 thanh ngang quanh ban công
                    float a0 = k * Mathf.PI * 2 / 12, a1 = (k + 1) * Mathf.PI * 2 / 12;
                    Vector3 q0 = p + up * (top + 1.3f) + new Vector3(Mathf.Cos(a0), 0, Mathf.Sin(a0)) * 2.86f;
                    Vector3 q1 = p + up * (top + 1.3f) + new Vector3(Mathf.Cos(a1), 0, Mathf.Sin(a1)) * 2.86f;
                    lm.Lang(q0 + up * -0.88f, q0, 0.06f, 0.06f, 4, SatToi);
                    lm.Lang(q0, q1, 0.06f, 0.06f, 4, SatToi);
                }
            lm.Lang(p + up * (top + 0.42f), p + up * (top + 3.2f), 1.6f, 1.6f, canh, new Color(1f, 0.93f, 0.62f));   // phòng đèn
            lm.Lang(p + up * (top + 3.2f), p + up * (top + 5.2f), 2.1f, 0.16f, canh, DoGach);                       // mái
            lm.Lang(p + up * (top + 5.2f), p + up * (top + 6.0f), 0.26f, 0.06f, 4, SatToi);                         // cột thu lôi
            if (chiTiet)
            {   // cửa ra vào + ô cửa sổ dọc thân
                var q = Quaternion.Euler(0, huong, 0);
                Vector3 truoc = q * Vector3.forward;
                lm.Hop(p + up * 3.9f + truoc * 3.1f, q, new Vector3(0.62f, 1.3f, 0.16f), GoToi);
                for (int b = 1; b < Bang; b += 2)
                {
                    float y = 2.6f + H * (b + 0.5f) / Bang, rr = Mathf.Lerp(3.2f, 2.0f, (b + 0.5f) / Bang);
                    lm.Hop(p + up * y + truoc * rr, q, new Vector3(0.36f, 0.62f, 0.1f), SatToi);
                }
                // nhà người gác: tường vôi, mái ngói đỏ hai mái
                Vector3 ngang = q * Vector3.right;
                Vector3 nha = g + ngang * 7.2f + up * 1.3f;
                lm.Hop(nha, q, new Vector3(2.6f, 1.6f, 2.0f), TrangVoi);
                Vector3 m0 = nha + up * 1.6f, dinh = m0 + up * 1.6f;
                Vector3 X = ngang * 2.9f, Z = truoc * 2.3f;
                lm.TuNgoai(m0 - X + Z, m0 + X + Z, dinh + X, dinh - X, truoc + up, DoGach);
                lm.TuNgoai(m0 - X - Z, m0 + X - Z, dinh + X, dinh - X, -truoc + up, DoGach);
                lm.TamNgoai(m0 - X + Z * 0.86f, m0 - X - Z * 0.86f, dinh - X * 0.95f, -ngang, TrangVoi);
                lm.TamNgoai(m0 + X + Z * 0.86f, m0 + X - Z * 0.86f, dinh + X * 0.95f, ngang, TrangVoi);
                lm.Hop(nha + truoc * 2.02f + up * -0.5f, q, new Vector3(0.5f, 1.0f, 0.06f), GoToi);
            }
            return p + up * (top + 1.8f);
        }

        // ═════════════ thân thuyền (xác tàu, thuyền nan)

        /// <summary>Thân tàu từ các mặt cắt chữ U: mũi nhọn, đuôi tròn hơn, mạn cong lên ở hai đầu.
        /// thung(k, j) = true → bỏ tấm ván đó (lộ sườn). Mặt ngoài màu <paramref name="ngoai"/>, mặt trong <paramref name="trong"/>.</summary>
        static void ThanThuyen(LuoiMau lm, Vector3 g, Quaternion q, float L, float B, float D, Color ngoai, Color trong,
            int doan, int ngang, System.Func<int, int, bool> thung, bool suon)
        {
            var diem = new Vector3[doan + 1, ngang + 1];
            var truc = new Vector3[doan + 1];
            for (int k = 0; k <= doan; k++)
            {
                float z = -L / 2 + L * k / doan, zz = Mathf.Abs(2 * z / L);
                float w = Mathf.Max(B * Mathf.Sqrt(Mathf.Max(0, 1 - Mathf.Pow(zz, z > 0 ? 1.618f : 2.618f))), 0.06f);
                float sau = D * (0.618f + 0.382f * w / B), cong = D * 0.26f * zz * zz;
                truc[k] = g + q * new Vector3(0, D + cong, z);
                for (int j = 0; j <= ngang; j++)
                {
                    float th = -Mathf.PI / 2 + Mathf.PI * j / ngang;
                    diem[k, j] = g + q * new Vector3(w * Mathf.Sin(th), D + cong - (sau + cong) * Mathf.Cos(th), z);
                }
            }
            for (int k = 0; k < doan; k++)
                for (int j = 0; j < ngang; j++)
                {
                    if (thung != null && thung(k, j)) continue;
                    Vector3 a = diem[k, j], b = diem[k + 1, j], c = diem[k + 1, j + 1], d = diem[k, j + 1];
                    Vector3 ra = (a + c) * 0.5f - (truc[k] + truc[k + 1]) * 0.5f;
                    var m = (k + j) % 2 == 0 ? ngoai : Color.Lerp(ngoai, Color.black, 0.08f);   // ván so le sáng tối
                    lm.TuNgoai(a, b, c, d, ra, m);
                    lm.TuNgoai(a, b, c, d, -ra, trong);
                }
            if (!suon) return;
            for (int k = 1; k < doan; k += 2)                 // sườn gỗ
                for (int j = 0; j < ngang; j++)
                    lm.Lang(diem[k, j], diem[k, j + 1], 0.13f, 0.13f, 4, GoToi);
            lm.Lang(diem[0, ngang / 2], diem[doan, ngang / 2], 0.2f, 0.2f, 4, GoToi);   // sống đáy
        }

        /// <summary>Xác tàu buồm mắc cạn trên bãi: thân lún cát nghiêng 16°, mạn bên vỡ lộ sườn, cột buồm gãy, mảnh buồm rách bay, thùng gỗ.</summary>
        static void XacTau(LuoiMau full, LuoiMau vua, System.Func<float, float, Vector3> diem, float a)
        {
            var g = diem(0.76f, a); g.y = Mathf.Min(g.y, 1.6f) - 1.3f;
            if (KhoDao.Co("Dao_XacTau"))                                       // kit Blender: thân xiên 68° so với bờ, lún 1,3 m
            {
                KhoDao.Ve(full, "Dao_XacTau", 0, g, a + 68 * Mathf.Deg2Rad, 1); KhoDao.Ve(vua, "Dao_XacTau", 0, g, a + 68 * Mathf.Deg2Rad, 1);
                return;
            }
            Vector3 ra = new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a));
            float huong = Mathf.Atan2(ra.x, ra.z) * Mathf.Rad2Deg + 68;      // thân xiên so với bờ
            var q = Quaternion.Euler(0, huong, 0) * Quaternion.Euler(4.2f, 0, 16);
            Color go = new(0.5f, 0.4f, 0.3f), trong = new(0.32f, 0.26f, 0.2f);
            foreach (var (lm, ct) in new[] { (full, true), (vua, false) })
            {
                lm.lay = 0;
                System.Func<int, int, bool> vo = null;
                if (ct) vo = (k, j) => j >= 4 && k >= 3 && k <= 7 && (k + j) % 3 != 0;
                ThanThuyen(lm, g, q, 16.8f, 3.2f, 2.6f, go, trong, ct ? 10 : 5, ct ? 6 : 3, vo, ct);
                if (!ct) continue;
                // cột buồm gãy + khúc gãy nằm trên cát
                Vector3 chan = g + q * new Vector3(0, 2.2f, 1.6f);
                Vector3 ngon = chan + q * new Vector3(0.62f, 6.8f, -0.42f);
                lm.Lang(chan, ngon, 0.36f, 0.3f, 6, GoMuc);
                Vector3 doan0 = g + ra * 6.8f + Vector3.up * 0.9f, doan1 = doan0 + Quaternion.Euler(0, huong, 0) * new Vector3(0, 0.2f, 7.2f);
                lm.Lang(doan0, doan1, 0.3f, 0.26f, 6, GoMuc);
                // mảnh buồm rách treo trên ngọn cột, lay theo gió
                Vector3 ngang = q * Vector3.right;
                Color vai = new(0.88f, 0.82f, 0.68f);
                lm.Tam2(ngon, ngon + ngang * 2.6f + Vector3.down * 1.6f, ngon + Vector3.down * 2.6f, vai, vai, vai, 0, 0.62f, 0.42f);
                lm.Tam2(ngon + Vector3.down * 2.6f, ngon + ngang * 2.6f + Vector3.down * 1.6f, ngon + ngang * 1.6f + Vector3.down * 3.8f, vai, vai, vai, 0.42f, 0.62f, 1);
                // thùng gỗ rơi vãi
                for (int i = 0; i < 3; i++)
                {
                    Vector3 t = g + Quaternion.Euler(0, huong + 120 * i, 0) * new Vector3(4.2f + i, 0, 2.6f) + Vector3.up * 1.0f;
                    lm.Lang(t, t + Vector3.up * 1.1f, 0.52f, 0.52f, 7, i == 1 ? GoToi : GoSang);
                }
            }
        }

        // ═════════════ thuyền nan, phao

        static void Thuyen(LuoiMau lm, Vector3 g, float huong, float L, Color son, bool chiTiet)
        {
            var q = Quaternion.Euler(0, huong, 0);
            lm.lay = 0;
            ThanThuyen(lm, g, q, L, L * 0.17f, L * 0.12f, son, GoSang, chiTiet ? 6 : 3, chiTiet ? 4 : 2, null, false);
            if (!chiTiet) return;
            for (int i = -1; i <= 1; i += 2)   // hai ghế ngang
                lm.Hop(g + q * new Vector3(0, L * 0.1f, i * L * 0.16f), q, new Vector3(L * 0.15f, 0.05f, 0.16f), GoToi);
            lm.Lang(g + q * new Vector3(-L * 0.12f, L * 0.13f, -L * 0.1f), g + q * new Vector3(L * 0.12f, L * 0.16f, L * 0.42f), 0.05f, 0.05f, 4, GoSang);   // mái chèo
        }

        static void Phao(LuoiMau lm, Vector3 p)
        {
            if (KhoDao.Ve(lm, "Dao_Phao", 0, p, p.x * 0.1f, 0.618f)) return;
            lm.lay = 0;
            lm.Lang(p + Vector3.down * 0.62f, p + Vector3.up * 0.62f, 0.62f, 0.62f, 8, DoGach);
            lm.Lang(p + Vector3.up * 0.62f, p + Vector3.up * 1.0f, 0.5f, 0.2f, 8, TrangVoi);
            lm.Lang(p + Vector3.up * 1.0f, p + Vector3.up * 2.6f, 0.08f, 0.08f, 4, new Color(0.98f, 0.8f, 0.2f));
        }

        // ═════════════ cầu tàu gỗ + chòi cuối cầu

        static void CauTau(LuoiMau full, LuoiMau vua, System.Func<float, float, Vector3> diem, float a, System.Random rr)
        {
            Vector3 ra = new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a)), ngang = Vector3.Cross(Vector3.up, ra);
            const float San = 2.2f;
            float u0 = 0.6f;
            while (u0 < 0.9f && diem(u0, a).y > San) u0 += 0.01f;            // điểm cầu chạm bãi
            Vector3 dau = diem(u0, a), cuoi = diem(0.99f, a);
            dau.y = cuoi.y = San;
            float dai = Vector3.Distance(dau, cuoi);
            if (dai < 6.8f) return;
            var q = Quaternion.LookRotation(ra);
            bool kit = KhoDao.Co("Dao_CauTau");
            if (kit)                                                            // kit Blender: gốc ở đầu bờ, thân cầu chạy ra biển, dài 29 m
            {
                float tl = Mathf.Clamp(dai / 29f, 0.618f, 1.618f);
                var g0 = new Vector3(dau.x, 0, dau.z);                            // gốc kit = mặt nước
                KhoDao.Ve(full, "Dao_CauTau", 0, g0, a, tl); KhoDao.Ve(vua, "Dao_CauTau", 0, g0, a, tl);
                cuoi = dau + ra * 29f * tl;
            }
            foreach (var (lm, ct) in kit ? System.Array.Empty<(LuoiMau, bool)>() : new[] { (full, true), (vua, false) })
            {
                lm.lay = 0;
                if (ct)
                {
                    int soVan = Mathf.CeilToInt(dai / 0.62f);
                    for (int i = 0; i < soVan; i++)                             // ván lát so le
                    {
                        Vector3 c = Vector3.Lerp(dau, cuoi, (i + 0.5f) / soVan);
                        lm.Hop(c, q * Quaternion.Euler(0, (i % 3 - 1) * 1.6f, 0), new Vector3(1.3f, 0.08f, 0.26f), i % 2 == 0 ? GoSang : GoMuc);
                    }
                    for (float s = 0; s <= dai; s += 2.6f)                      // cọc hai bên
                        foreach (int b in new[] { -1, 1 })
                        {
                            Vector3 c = dau + ra * s + ngang * b * 1.2f;
                            lm.Lang(new Vector3(c.x, -4.2f, c.z), new Vector3(c.x, San + 0.62f, c.z), 0.18f, 0.16f, 6, GoToi);
                        }
                }
                else lm.Hop((dau + cuoi) * 0.5f, q, new Vector3(1.3f, 0.1f, dai * 0.5f), GoSang);
                // sàn cuối cầu + chòi lá
                Vector3 san = cuoi + ra * 2.1f;
                lm.Hop(san, q, new Vector3(2.6f, 0.1f, 2.6f), GoSang);
                if (ct)
                    foreach (var (x, z) in new[] { (-1, -1), (1, -1), (1, 1), (-1, 1) })
                    {
                        Vector3 c = san + ngang * x * 2.3f + ra * z * 2.3f;
                        lm.Lang(new Vector3(c.x, -4.2f, c.z), new Vector3(c.x, San, c.z), 0.22f, 0.2f, 6, GoToi);
                    }
                Choi(lm, san + Vector3.up * 0.1f, q, ct);
            }
            // phao + thuyền nan buộc cạnh cầu (chỉ lưới gần)
            Phao(full, cuoi + ra * 6.8f + ngang * 4.2f);
            Phao(full, cuoi + ra * 6.8f - ngang * 4.2f);
            var tp = cuoi - ra * 2.6f + ngang * 2.9f; tp.y = 0.16f;
            Thuyen(full, tp, Mathf.Atan2(ra.x, ra.z) * Mathf.Rad2Deg + (float)rr.NextDouble() * 10, 5.2f, new Color(0.86f, 0.3f, 0.26f), true);
        }

        /// <summary>Chòi gỗ vuông mái lá chóp nón (cuối cầu tàu).</summary>
        static void Choi(LuoiMau lm, Vector3 nen, Quaternion q, bool chiTiet)
        {
            Vector3 X = q * Vector3.right, Z = q * Vector3.forward, up = Vector3.up;
            lm.Hop(nen + up * 1.3f, q, new Vector3(1.6f, 1.3f, 1.6f), new Color(0.72f, 0.58f, 0.4f));   // vách ván
            if (chiTiet)
            {
                lm.Hop(nen + up * 1.0f + Z * 1.62f, q, new Vector3(0.5f, 1.0f, 0.05f), GoToi);         // cửa
                lm.Hop(nen + up * 1.6f + X * 1.62f, q, new Vector3(0.05f, 0.42f, 0.5f), GoToi);        // ô cửa sổ
            }
            Vector3 m = nen + up * 2.6f, dinh = nen + up * 4.6f;
            Vector3[] goc = { m - X * 2.2f - Z * 2.2f, m + X * 2.2f - Z * 2.2f, m + X * 2.2f + Z * 2.2f, m - X * 2.2f + Z * 2.2f };
            for (int i = 0; i < 4; i++)
            {
                Vector3 a = goc[i], b = goc[(i + 1) % 4], giua = (a + b) * 0.5f - nen;
                giua.y = 0;
                lm.TamNgoai(a, b, dinh, giua.normalized + up, i % 2 == 0 ? Rom : RomToi);
                lm.TamNgoai(a, b, dinh, -(giua.normalized + up), RomToi);                              // mặt dưới mái
            }
        }

        // ═════════════ lều ngư dân trên cọc + giàn phơi lưới + thuyền kéo lên bãi

        static void LeuNguDan(LuoiMau full, LuoiMau vua, System.Func<float, float, Vector3> diem, float a, System.Random rr)
        {
            float u = 0.6f;
            while (u < 0.76f && diem(u, a).y > 3.2f) u += 0.01f;                // đặt trên bãi cát phía trên mép sóng
            var g = diem(u, a);
            if (g.y < 1.6f) return;
            Vector3 ra = new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a)), ngang = Vector3.Cross(Vector3.up, ra), up = Vector3.up;
            var q = Quaternion.LookRotation(ra);
            Color tre = new(0.78f, 0.66f, 0.42f);
            float huongThuyen = Mathf.Atan2(ngang.x, ngang.z) * Mathf.Rad2Deg + 16 * (float)rr.NextDouble();
            foreach (var (lm, ct) in new[] { (full, true), (vua, false) })
            {
                lm.lay = 0;
                Vector3 san = g + up * 1.6f;
                if (ct)
                    foreach (var (x, z) in new[] { (-1, -1), (1, -1), (1, 1), (-1, 1) })
                    {
                        Vector3 c = g + ngang * x * 2.3f + ra * z * 1.6f;
                        lm.Lang(c + up * -0.62f, c + up * 1.6f, 0.16f, 0.14f, 5, GoToi);
                    }
                lm.Hop(san, q, new Vector3(2.6f, 0.1f, 1.9f), GoSang);                              // sàn
                lm.Hop(san + up * 1.2f, q, new Vector3(2.3f, 1.1f, 1.6f), tre);                       // vách tre
                // mái chữ A, lá dừa, chìa ra trước
                Vector3 m = san + up * 2.3f, noc = san + up * 4.2f;
                Vector3 X = ngang * 2.9f, Z = ra * 2.3f;
                lm.TuNgoai(m - X + Z, m + X + Z, noc + X, noc - X, ra + up, Rom);
                lm.TuNgoai(m - X - Z, m + X - Z, noc + X, noc - X, -ra + up, RomToi);
                lm.TuNgoai(m - X + Z, m + X + Z, noc + X, noc - X, -ra - up, RomToi);
                lm.TuNgoai(m - X - Z, m + X - Z, noc + X, noc - X, ra - up, RomToi);
                lm.TamNgoai(m - X * 0.8f + Z * 0.7f, m - X * 0.8f - Z * 0.7f, noc - X * 0.8f, -ngang, tre);
                lm.TamNgoai(m + X * 0.8f + Z * 0.7f, m + X * 0.8f - Z * 0.7f, noc + X * 0.8f, ngang, tre);
                if (!ct) continue;
                lm.Hop(san + up * 1.0f + ra * 1.62f, q, new Vector3(0.5f, 0.86f, 0.05f), GoToi);    // cửa
                // thang
                Vector3 t0 = g + ra * 2.6f, t1 = san + ra * 1.7f;
                lm.Lang(t0 + ngang * 0.36f, t1 + ngang * 0.36f, 0.06f, 0.06f, 4, GoToi);
                lm.Lang(t0 - ngang * 0.36f, t1 - ngang * 0.36f, 0.06f, 0.06f, 4, GoToi);
                for (int i = 1; i < 4; i++)
                {
                    Vector3 c = Vector3.Lerp(t0, t1, i / 4f);
                    lm.Lang(c - ngang * 0.36f, c + ngang * 0.36f, 0.05f, 0.05f, 4, GoSang);
                }
                // giàn phơi lưới: 2 cọc + xà, lưới rủ xuống lay theo gió
                Vector3 gian = g + ngang * 5.2f + ra * 1.0f;
                Vector3 c0 = gian - ra * 2.1f, c1 = gian + ra * 2.1f;
                lm.Lang(c0, c0 + up * 2.6f, 0.1f, 0.1f, 5, GoToi);
                lm.Lang(c1, c1 + up * 2.6f, 0.1f, 0.1f, 5, GoToi);
                lm.Lang(c0 + up * 2.6f, c1 + up * 2.6f, 0.07f, 0.07f, 4, GoToi);
                Color luoi = new(0.24f, 0.34f, 0.32f), luoiSang = new(0.36f, 0.46f, 0.4f);
                for (int i = 0; i < 6; i++)
                {
                    Vector3 tren = Vector3.Lerp(c0, c1, (i + 0.5f) / 6) + up * 2.6f;
                    Vector3 duoi = tren + up * -(1.6f + 0.42f * Mathf.Sin(i * 1.618f)) + ngang * 0.16f;
                    lm.Tam2(tren - ra * 0.3f, tren + ra * 0.3f, duoi, luoi, luoi, luoiSang, 0, 0, 0.42f);
                }
                // thuyền nan kéo lên bãi
                var tp = g + ra * 6.8f - ngang * 3.2f;
                tp.y = diem(Mathf.Min(u + 0.06f, 0.79f), a - 0.06f).y - 0.2f;
                Thuyen(lm, tp, huongThuyen, 4.2f, new Color(0.24f, 0.62f, 0.52f), true);
                // giỏ cá
                lm.Lang(g + ngang * 2.6f + ra * 2.6f, g + ngang * 2.6f + ra * 2.6f + up * 0.62f, 0.36f, 0.42f, 7, new Color(0.7f, 0.56f, 0.32f));
            }
        }

        // ═════════════ thực vật

        /// <summary>Cây tán rộng (bàng biển xanh; 26 % là phượng đỏ): thân cong 2 đốt, tán gồm 3–5 khối tròn thô.</summary>
        static void CayTan(LuoiMau lm, Vector3 g, float cao, bool phuong, System.Random rr, bool chiTiet)
        {
            float Ng() => (float)rr.NextDouble();
            float xoay = Ng() * Mathf.PI * 2;
            Vector3 h = new Vector3(Mathf.Cos(xoay), 0, Mathf.Sin(xoay));
            Vector3 giua = g + Vector3.up * cao * 0.5f + h * cao * 0.1f, ngon = g + Vector3.up * cao * 0.78f + h * cao * 0.06f;
            lm.lay = 0;
            lm.Lang(g, giua, 0.42f, 0.32f, chiTiet ? 6 : 4, GoSang);
            lm.Lang(giua, ngon, 0.32f, 0.2f, chiTiet ? 6 : 4, GoSang);
            Color la = phuong ? new Color(0.9f, 0.3f, 0.2f) : Color.Lerp(new Color(0.24f, 0.56f, 0.24f), new Color(0.38f, 0.66f, 0.26f), Ng());
            Color laToi = Color.Lerp(la, Color.black, 0.26f);
            int soKhoi = chiTiet ? 3 + (int)(Ng() * 3) : 2;
            for (int k = 0; k < soKhoi; k++)
            {
                float a = k * 2.4f + Ng();
                float s = cao * (0.26f + Ng() * 0.12f);
                Vector3 c = ngon + new Vector3(Mathf.Cos(a), 0.2f + Ng() * 0.3f, Mathf.Sin(a)) * cao * 0.2f;
                lm.lay = 0.16f;
                lm.Lang(c, c + Vector3.up * s * 0.62f, s, s * 0.42f, chiTiet ? 7 : 5, la);                     // nửa trên
                lm.Lang(c + Vector3.down * s * 0.42f, c, s * 0.62f, s, chiTiet ? 7 : 5, laToi);                // nửa dưới tối hơn
            }
            lm.lay = 0;
        }

        static readonly Color[] MauHoa =
        {
            new(0.95f, 0.26f, 0.3f), new(1f, 0.84f, 0.2f), new(0.98f, 0.96f, 0.92f), new(0.98f, 0.56f, 0.72f), new(0.62f, 0.42f, 0.86f),
        };

        /// <summary>Khóm 2–4 bông hoa 5 cánh trên cuống ngắn, lay nhẹ.</summary>
        static void Hoa(LuoiMau lm, Vector3 p, System.Random rr)
        {
            Color mau = MauHoa[rr.Next(MauHoa.Length)], nhuy = new(1f, 0.9f, 0.36f), cuong = new(0.24f, 0.52f, 0.2f);
            int so = 2 + rr.Next(3);
            for (int k = 0; k < so; k++)
            {
                float a = (float)rr.NextDouble() * Mathf.PI * 2, h = 0.36f + (float)rr.NextDouble() * 0.36f;
                Vector3 goc = p + new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a)) * (float)rr.NextDouble() * 0.62f;
                Vector3 c = goc + Vector3.up * h;
                lm.Tam2(goc - Vector3.right * 0.03f, c, goc + Vector3.right * 0.03f, cuong, cuong, cuong, 0, 0.42f, 0);
                for (int i = 0; i < 5; i++)
                {
                    float b = a + i * Mathf.PI * 2 / 5;
                    Vector3 d0 = new Vector3(Mathf.Cos(b - 0.36f), 0.16f, Mathf.Sin(b - 0.36f)) * 0.16f;
                    Vector3 d1 = new Vector3(Mathf.Cos(b), 0.26f, Mathf.Sin(b)) * 0.26f;
                    Vector3 d2 = new Vector3(Mathf.Cos(b + 0.36f), 0.16f, Mathf.Sin(b + 0.36f)) * 0.16f;
                    lm.Tam2(c, c + d0, c + d1, nhuy, mau, mau, 0.42f, 0.42f, 0.42f);
                    lm.Tam2(c, c + d1, c + d2, nhuy, mau, mau, 0.42f, 0.42f, 0.42f);
                }
            }
        }

        static readonly Color[] MauSanHo =
        {
            new(0.98f, 0.46f, 0.58f), new(1f, 0.58f, 0.3f), new(0.66f, 0.42f, 0.88f), new(0.98f, 0.86f, 0.36f), new(0.3f, 0.82f, 0.74f),
        };

        /// <summary>San hô dưới nước nông: nhánh sừng hươu hoặc khối não tròn. Màu rực vì nước hấp thụ bớt.</summary>
        static void SanHo(LuoiMau lm, Vector3 p, System.Random rr)
        {
            if (KhoDao.Co("Dao_SanHo"))
            {
                int k = rr.Next(16);
                KhoDao.Ve(lm, "Dao_SanHo", k, p, (float)rr.NextDouble() * 6.28f, 0.382f + (float)rr.NextDouble() * 0.236f);
                return;
            }
            Color m = MauSanHo[rr.Next(MauSanHo.Length)];
            lm.lay = 0;
            if (rr.NextDouble() < 0.382)
            {
                float s = 0.62f + (float)rr.NextDouble() * 0.62f;
                lm.Lang(p + Vector3.down * 0.2f, p + Vector3.up * s * 0.62f, s, s * 0.38f, 7, m);
                return;
            }
            int so = 3 + rr.Next(3);
            for (int k = 0; k < so; k++)
            {
                float a = (float)rr.NextDouble() * Mathf.PI * 2, nghieng = 0.26f + (float)rr.NextDouble() * 0.42f;
                float dai = 0.62f + (float)rr.NextDouble() * 1.0f;
                Vector3 d = (Vector3.up + new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a)) * nghieng).normalized;
                Vector3 giua = p + d * dai * 0.62f;
                lm.Lang(p, giua, 0.16f, 0.12f, 5, m);
                Vector3 d2 = (d + new Vector3(Mathf.Cos(a + 1.6f), 0, Mathf.Sin(a + 1.6f)) * 0.42f).normalized;
                lm.Lang(giua, giua + d * dai * 0.42f, 0.12f, 0.06f, 5, m);
                lm.Lang(giua, giua + d2 * dai * 0.38f, 0.1f, 0.05f, 5, Color.Lerp(m, Color.white, 0.16f));
            }
        }

        /// <summary>Rong biển: 3 dải mảnh 4 đốt, gốc đứng yên, ngọn lay (không nhô khỏi mặt nước).</summary>
        static void Rong(LuoiMau lm, Vector3 p, System.Random rr)
        {
            Color goc = new(0.26f, 0.46f, 0.22f), ngon = new(0.56f, 0.7f, 0.3f);
            for (int k = 0; k < 3; k++)
            {
                float a = (float)rr.NextDouble() * Mathf.PI * 2;
                Vector3 g = p + new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a)) * 0.42f;
                float cao = Mathf.Min(1.6f + (float)rr.NextDouble() * 1.6f, -0.42f - g.y);
                if (cao < 0.62f) continue;
                Vector3 ngang = new Vector3(-Mathf.Sin(a), 0, Mathf.Cos(a)) * 0.13f;
                for (int s = 0; s < 4; s++)
                {
                    float u0 = s / 4f, u1 = (s + 1) / 4f;
                    Vector3 a0 = g + Vector3.up * cao * u0 + ngang * Mathf.Sin(u0 * 6), a1 = g + Vector3.up * cao * u1 + ngang * Mathf.Sin(u1 * 6);
                    Color m0 = Color.Lerp(goc, ngon, u0), m1 = Color.Lerp(goc, ngon, u1);
                    lm.Tam2(a0 - ngang, a0 + ngang, a1 + ngang, m0, m0, m1, u0, u0, u1);
                    lm.Tam2(a0 - ngang, a1 + ngang, a1 - ngang, m0, m1, m1, u0, u1, u1);
                }
            }
        }
    }
}
