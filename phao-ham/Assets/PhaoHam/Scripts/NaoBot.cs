using UnityEngine;

namespace PhaoHam
{
    /// <summary>Bộ não bot (máy chủ): chọn mục tiêu theo ưu tiên (gần, yếu máu, thủng được giáp, đang lộ mạn, bị định vị),
    /// giữ cự ly 0,618 tầm và đặt chéo góc giáp, né đạn bằng đổi số máy khi thấy đạn sắp rơi gần, ngắm đón đầu có sai số,
    /// chọn đạn theo giáp, dùng kỹ năng + đạn xích, sửa chữa, chiếm vùng (chế độ 3 vùng).
    /// Vòng 2: giữ đội hình (không lạc xa đồng đội), rút lui khi yếu máu, gỡ kẹt đảo, không bắn khi đồng đội ở gần điểm rơi,
    /// bẻ lái analog tỉ lệ theo góc lệch (mượt, không lắc).</summary>
    public class NaoBot
    {
        const float Nhip = 0.26f;
        readonly ShipNet s;
        readonly float saiSo, lechHuong;
        ShipNet muc;
        float doiMuc, conNe, doiTocDinhKy, nghiKyNang, giayKet, conGo;
        int huongGo = 1;
        sbyte gaNe = 4, gaThuong = 4;

        public NaoBot(ShipNet s)
        {
            this.s = s;
            saiSo = Random.Range(0.382f, 1f);           // bot giỏi/dở khác nhau
            lechHuong = Random.value < 0.5f ? -1 : 1;
        }

        float DiemUuTien(ShipNet o, Vector3 p)
        {
            Vector3 toi = o.transform.position - p; toi.y = 0;
            float kc = toi.magnitude;
            float d = kc / s.S.tamBan * (0.618f + o.TiLeMau);                       // gần + yếu máu
            float xuyen = s.S.xuyenAP * Mathf.Lerp(1f, 0.618f, Mathf.Clamp01(kc / s.S.tamBan));
            if (xuyen > o.S.giapMan * 1.2f) d *= 0.786f;                              // thủng được giáp
            float lo = Mathf.Abs(Vector3.Dot(o.transform.right, toi.normalized));     // 1 = đang lộ trọn mạn
            d *= Mathf.Lerp(1f, 0.786f, lo);
            if (o.DangBiDinhVi) d *= 0.618f;                                          // đồng đội đã đánh dấu
            if (kc > s.S.tamBan) d *= 1.618f;
            return d;
        }

        public DauVao NghiRa()
        {
            var S = s.S;
            var td = TranDau.I;
            var v = new DauVao { ga = gaThuong, dan = s.danNV.Value };
            Vector3 p = s.transform.position;

            if ((doiMuc -= Nhip) <= 0 || muc == null || muc.chim.Value || !muc.IsSpawned)
            {
                doiMuc = 4.2f; muc = null; float tot = float.MaxValue;
                foreach (var o in ShipNet.TatCa)
                {
                    if (o.doi.Value == s.doi.Value || o.chim.Value || !o.IsSpawned) continue;
                    if (o.BiKhoiChe(p)) continue;                                         // tàu trong khói: không thấy
                    float d = DiemUuTien(o, p);
                    if (d < tot) { tot = d; muc = o; }
                }
            }

            float huongMuon;
            float kc = float.MaxValue;
            if (muc == null) { huongMuon = HuongVung(p); v.ngam = p + s.transform.forward * 500; }
            else
            {
                Vector3 tp = muc.transform.position;
                Vector3 toi = tp - p; toi.y = 0;
                kc = toi.magnitude;
                float goc = Mathf.Atan2(toi.x, toi.z) * Mathf.Rad2Deg;
                float cuLy = S.tamBan * (s.lop.Value == 0 ? 0.5f : 0.618f);
                float chech = s.lop.Value == 2 ? 58 : 74;                                  // Rùa giáp dày: đặt chéo hơn để đạn nảy
                if (kc > cuLy * 1.236f) huongMuon = goc + 26 * lechHuong;                 // tiến vào chéo góc
                else if (kc < cuLy * 0.786f) huongMuon = goc + 180 - 32 * lechHuong;      // lùi ra
                else huongMuon = goc + chech * lechHuong;                                 // giữ cự ly, quay mạn bắn

                // rút lui khi yếu máu và địch đã trong tầm: chạy chéo ra xa, vẫn giữ mạn chéo để đạn nảy
                if (s.TiLeMau < 0.382f && kc < muc.S.tamBan * 1.1f && ConDongDoiSong())
                    huongMuon = goc + 180 - 42 * lechHuong;

                // chiếm vùng khi cần (mục tiêu ở xa)
                if (td != null && kc > S.tamBan)
                {
                    if (td.cheDo.Value == 1) huongMuon = HuongVung(p);
                    else if ((s.doi.Value == 0 && td.chiem.Value < -26) || (s.doi.Value == 1 && td.chiem.Value > 26))
                        huongMuon = Mathf.Atan2(-p.x, -p.z) * Mathf.Rad2Deg;
                }

                // ngắm đón đầu: lặp 2 lần thời gian bay
                Vector3 dich = tp;
                for (int i = 0; i < 2; i++)
                {
                    DanDao.Goc(p, dich, S.vDan, out float a);
                    float t = DanDao.ThoiGianBay((dich - p).magnitude, a, S.vDan);
                    dich = tp + muc.VanToc * t;
                }
                dich += Random.insideUnitSphere * (muc.S.B * 2.6f * saiSo);
                dich.y = muc.S.fb * 0.5f;
                v.ngam = dich;
                v.ban = kc < S.tamBan * 1.02f && !DongDoiGanDiemRoi(dich, muc);
                // đạn: xuyên giáp nếu thủng được mạn, không thì nổ mảnh
                float xuyenTaiCho = S.xuyenAP * Mathf.Lerp(1f, 0.618f, kc / S.tamBan);
                bool thung = xuyenTaiCho > muc.S.giapMan * 1.2f && xuyenTaiCho < muc.S.giapMan * 4.236f * 0.8f;
                v.dan = (byte)(thung ? LoaiDan.XuyenGiap : LoaiDan.NoManh);
                // đạn xích: hãm tàu nhanh đang chạy, còn khỏe, ở tầm trung
                if (!s.napXich.Value && s.soXich.Value > 0 && muc.VanToc.magnitude > muc.S.tocDo * 0.8f
                    && kc > S.tamBan * 0.382f && kc < S.tamBan && muc.TiLeMau > 0.5f && Random.value < 0.05f)
                    s.ThucHien(HanhDong.NapXich);
            }

            // né đạn: thấy đạn địch sắp rơi quanh mình → đổi số máy (tăng hoặc giảm đột ngột) vài giây
            bool nguy = QuanLyDan.I != null && QuanLyDan.I.DanSapRoiGan(p, S.L * 1.236f, s.doi.Value);
            if (nguy && conNe <= 0)
            {
                conNe = Random.Range(2.6f, 4.2f);
                sbyte hienTai = s.gaNV.Value;
                gaNe = hienTai >= 3 ? (sbyte)Random.Range(0, 2) : (sbyte)4;
            }
            if (conNe > 0) { conNe -= Nhip; v.ga = gaNe; }
            else if ((doiTocDinhKy -= Nhip) <= 0)
            {
                doiTocDinhKy = Random.Range(6.8f, 11f);                                   // thỉnh thoảng đổi nhịp cho khó đoán
                gaThuong = kc < S.tamBan ? (sbyte)Random.Range(3, 5) : (sbyte)4;
                v.ga = gaThuong;
            }

            DungKyNang(nguy, kc);

            // giữ đội hình: lạc quá xa đồng đội gần nhất (>φ×tầm) thì nhập lại, trừ khi đang đánh tầm gần
            if (muc == null || kc > S.tamBan)
            {
                Vector3? ban = DongDoiGanNhat(p, out float kcBan);
                if (ban.HasValue && kcBan > S.tamBan * Phi.V)
                {
                    Vector3 toiBan = ban.Value - p;
                    huongMuon = Mathf.Atan2(toiBan.x, toiBan.z) * Mathf.Rad2Deg + 16 * lechHuong;
                }
            }

            // né đảo và biên bản đồ
            Vector3 f = s.transform.forward;
            float nhin = Mathf.Max(S.L * 2.6f, Mathf.Abs(s.tocDoNV.Value) * 6.8f);
            Vector3 goc0 = new Vector3(p.x, 1, p.z);
            if (Physics.SphereCast(goc0, S.B, f, out _, nhin, TheGioi.LopDao))
            {
                bool traiThoang = !Physics.SphereCast(goc0, S.B, Quaternion.Euler(0, -42, 0) * f, out _, nhin, TheGioi.LopDao);
                huongMuon = s.transform.eulerAngles.y + (traiThoang ? -68 : 68);
                if (v.ga < 2) v.ga = 2;
            }
            float bien = BangTau.NuaBanDo - 168;
            if (Mathf.Abs(p.x) > bien || Mathf.Abs(p.z) > bien) huongMuon = Mathf.Atan2(-p.x, -p.z) * Mathf.Rad2Deg;

            // gỡ kẹt: đặt máy chạy tới mà tàu gần như đứng yên quá 2,6 s → lùi + bẻ lái ngược 2,6 s
            if (conGo > 0)
            {
                conGo -= Nhip;
                v.ga = -1; v.ban = v.ban && muc != null;
                huongMuon = s.transform.eulerAngles.y + 90 * huongGo;
            }
            else if (v.ga >= 2 && Mathf.Abs(s.tocDoNV.Value) < S.tocDo * 0.09f)
            {
                if ((giayKet += Nhip) > 4.236f)
                {
                    giayKet = 0; conGo = 2.618f; huongGo = -huongGo;
                    TuThu.SoKetDao++;
                }
            }
            else giayKet = 0;

            float sai = Mathf.DeltaAngle(s.transform.eulerAngles.y, huongMuon);
            v.lai = (sbyte)(Mathf.Abs(sai) < 4 ? 0 : sai > 0 ? 1 : -1);
            if (conGo > 0) v.lai = (sbyte)(-huongGo);   // lùi: lái ngược chiều để đuôi quay ra
            else v.laiTho = (sbyte)Mathf.Clamp(Mathf.RoundToInt(sai * 2.618f), -100, 100);   // analog: lệch 38° trở lên thì hết lái
            if (v.laiTho == 0 && v.lai != 0) v.laiTho = (sbyte)(v.lai * 100);
            bool hongNang = s.Hong(BoPhan.BanhLai) || s.Hong(BoPhan.May);
            v.suaChua = hongNang || ((s.chay.Value || s.Hong(BoPhan.Thung)) && s.hp.Value < s.S.hp * 0.786f);
            return v;
        }

        /// <summary>Chế độ 3 vùng: tới vùng ưu tiên (mỗi bot một vùng) nếu đội chưa giữ, không thì vùng gần nhất chưa giữ.</summary>
        float HuongVung(Vector3 p)
        {
            var td = TranDau.I;
            if (td == null || td.cheDo.Value != 1) return Mathf.Atan2(-p.x, -p.z) * Mathf.Rad2Deg;
            int uuTien = (int)(s.NetworkObjectId % 3), chon = -1;
            if (td.ChuVung(uuTien) != s.doi.Value) chon = uuTien;
            else
            {
                float tot = float.MaxValue;
                for (int i = 0; i < 3; i++)
                {
                    if (td.ChuVung(i) == s.doi.Value) continue;
                    float d = (TranDau.ViTriVung(i) - p).sqrMagnitude;
                    if (d < tot) { tot = d; chon = i; }
                }
            }
            if (chon < 0) chon = uuTien;   // giữ hết rồi: canh vùng của mình
            Vector3 toi = TranDau.ViTriVung(chon) - p;
            if (toi.magnitude < TranDau.BanKinhVung * 0.5f) return s.transform.eulerAngles.y + 26 * lechHuong;   // lượn trong vùng
            return Mathf.Atan2(toi.x, toi.z) * Mathf.Rad2Deg;
        }

        bool ConDongDoiSong()
        {
            foreach (var o in ShipNet.TatCa) if (o != s && o.doi.Value == s.doi.Value && !o.chim.Value) return true;
            return false;
        }

        Vector3? DongDoiGanNhat(Vector3 p, out float kc)
        {
            kc = float.MaxValue; Vector3? tot = null;
            foreach (var o in ShipNet.TatCa)
            {
                if (o == s || o.doi.Value != s.doi.Value || o.chim.Value) continue;
                float d = (o.transform.position - p).magnitude;
                if (d < kc) { kc = d; tot = o.transform.position; }
            }
            return tot;
        }

        /// <summary>Không bắn nếu có đồng đội trong vòng tản quanh điểm rơi (hoặc sát mạn mình theo hướng bắn).</summary>
        bool DongDoiGanDiemRoi(Vector3 dich, ShipNet mucTieu)
        {
            Vector3 p = s.transform.position;
            float r = s.BanKinhTan(p, dich) * Phi.V;
            Vector3 huong = dich - p; huong.y = 0; float dai = huong.magnitude;
            if (dai < 1) return false;
            huong /= dai;
            foreach (var o in ShipNet.TatCa)
            {
                if (o == s || o == mucTieu || o.doi.Value != s.doi.Value || o.chim.Value) continue;
                Vector3 q = o.transform.position; q.y = 0; Vector3 d = dich; d.y = 0;
                if ((q - d).magnitude < r + o.S.L * 0.618f) return true;
                Vector3 tu = q - new Vector3(p.x, 0, p.z);
                float doc = Vector3.Dot(tu, huong);
                if (doc > 0 && doc < 110 && (tu - huong * doc).magnitude < o.S.L * 0.5f) return true;   // đồng đội chắn ngay trước nòng
            }
            return false;
        }

        bool San(int k) => s.HoiConLai(k) <= 0 && !s.DangHieuLuc(k);

        void DungKyNang(bool nguy, float kc)
        {
            if ((nghiKyNang -= Nhip) > 0) return;
            nghiKyNang = 1f;
            var S = s.S;
            float mau = s.TiLeMau;
            switch (s.lop.Value)
            {
                case 0:   // Cá Heo: khói khi bị dồn, tăng tốc để né / áp sát
                    if (nguy && mau < 0.618f && San(1)) s.ThucHien(HanhDong.KyNang2);
                    else if ((nguy || (kc < S.tamBan * 0.5f && mau < 0.5f)) && San(0)) s.ThucHien(HanhDong.KyNang1);
                    break;
                case 1:   // Cá Voi: định vị khi có địch trong tầm, sửa nhanh khi hỏng nặng / máu hồi được nhiều
                    if (kc < S.tamBan * LuatChoi.DinhViTam && San(0)) s.ThucHien(HanhDong.KyNang1);
                    if (San(1) && (s.mauCoTheHoi.Value > S.hp * 0.08f || ((s.Hong(BoPhan.BanhLai) || s.Hong(BoPhan.May)) && s.SuaChuaConLai > 0)))
                        s.ThucHien(HanhDong.KyNang2);
                    break;
                case 2:   // Rùa Biển: giáp tạm khi đạn đang tới, bắn chụm khi pháo sẵn sàng trong tầm
                    if (nguy && San(0)) s.ThucHien(HanhDong.KyNang1);
                    if (kc < S.tamBan && San(1))
                    {
                        int san = 0;
                        foreach (var th in s.thaps) if (th.nap <= 0 && th.trongCung) san++;
                        if (san >= 3) s.ThucHien(HanhDong.KyNang2);
                    }
                    break;
            }
        }
    }
}
