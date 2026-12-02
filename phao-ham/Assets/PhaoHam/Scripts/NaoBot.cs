using UnityEngine;

namespace PhaoHam
{
    /// <summary>Bộ não bot (máy chủ): giữ cự ly 0,618 tầm bắn, đặt chéo góc giáp, né đảo,
    /// ngắm đón đầu có sai số, chọn đạn theo giáp mục tiêu, dập lửa.</summary>
    public class NaoBot
    {
        readonly ShipNet s;
        readonly float saiSo, lechHuong;
        ShipNet muc;
        float doiMuc;

        public NaoBot(ShipNet s)
        {
            this.s = s;
            saiSo = Random.Range(0.382f, 1f);           // bot giỏi/dở khác nhau
            lechHuong = Random.value < 0.5f ? -1 : 1;
        }

        public DauVao NghiRa()
        {
            var S = s.S;
            var v = new DauVao { ga = 4, dan = s.danNV.Value };
            Vector3 p = s.transform.position;

            if ((doiMuc -= 0.26f) <= 0 || muc == null || muc.chim.Value || !muc.IsSpawned)
            {
                doiMuc = 6.8f; muc = null; float tot = float.MaxValue;
                foreach (var o in ShipNet.TatCa)
                {
                    if (o.doi.Value == s.doi.Value || o.chim.Value) continue;
                    float d = (o.transform.position - p).sqrMagnitude * (0.6f + o.TiLeMau); // ưu tiên tàu yếu máu
                    if (d < tot) { tot = d; muc = o; }
                }
            }

            float huongMuon;
            if (muc == null)
            {
                huongMuon = Mathf.Atan2(-p.x, -p.z) * Mathf.Rad2Deg;   // về vùng giữa
                v.ngam = p + s.transform.forward * 500;
            }
            else
            {
                Vector3 tp = muc.transform.position;
                Vector3 toi = tp - p; toi.y = 0;
                float kc = toi.magnitude;
                float goc = Mathf.Atan2(toi.x, toi.z) * Mathf.Rad2Deg;
                float cuLy = S.tamBan * (s.lop.Value == 0 ? 0.5f : 0.618f);
                if (kc > cuLy * 1.236f) huongMuon = goc + 26 * lechHuong;                 // tiến vào chéo góc
                else if (kc < cuLy * 0.786f) huongMuon = goc + 180 - 32 * lechHuong;      // lùi ra
                else huongMuon = goc + 74 * lechHuong;                                    // giữ cự ly, quay mạn bắn (chéo ~16° để dễ nảy đạn)

                // chiếm vùng nếu đội mình đang thua điểm
                var td = TranDau.I;
                if (td != null && kc > S.tamBan && ((s.doi.Value == 0 && td.chiem.Value < -26) || (s.doi.Value == 1 && td.chiem.Value > 26)))
                    huongMuon = Mathf.Atan2(-p.x, -p.z) * Mathf.Rad2Deg;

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
                v.ban = kc < S.tamBan * 1.02f;
                // đạn: xuyên giáp nếu thủng được mạn, không thì nổ mảnh
                float xuyenTaiCho = S.xuyenAP * Mathf.Lerp(1f, 0.618f, kc / S.tamBan);
                bool thung = xuyenTaiCho > muc.S.giapMan * 1.2f && xuyenTaiCho < muc.S.giapMan * 4.236f * 0.8f;
                v.dan = (byte)(thung ? LoaiDan.XuyenGiap : LoaiDan.NoManh);
            }

            // né đảo và biên bản đồ
            Vector3 f = s.transform.forward;
            float nhin = Mathf.Max(S.L * 2.6f, Mathf.Abs(s.tocDoNV.Value) * 6.8f);
            Vector3 goc0 = new Vector3(p.x, 1, p.z);
            if (Physics.SphereCast(goc0, S.B, f, out _, nhin, TheGioi.LopDao))
            {
                bool traiThoang = !Physics.SphereCast(goc0, S.B, Quaternion.Euler(0, -42, 0) * f, out _, nhin, TheGioi.LopDao);
                huongMuon = s.transform.eulerAngles.y + (traiThoang ? -68 : 68);
            }
            float bien = BangTau.NuaBanDo - 168;
            if (Mathf.Abs(p.x) > bien || Mathf.Abs(p.z) > bien) huongMuon = Mathf.Atan2(-p.x, -p.z) * Mathf.Rad2Deg;

            float sai = Mathf.DeltaAngle(s.transform.eulerAngles.y, huongMuon);
            v.lai = (sbyte)(Mathf.Abs(sai) < 4 ? 0 : sai > 0 ? 1 : -1);
            v.suaChua = s.chay.Value && s.hp.Value < s.S.hp * 0.618f;
            return v;
        }
    }
}
