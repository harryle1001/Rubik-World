using System.Collections.Generic;
using Unity.Netcode;
using UnityEngine;

namespace PhaoHam
{
    /// <summary>Bộ sinh sinh vật biển (tự tạo lúc khởi động, không cần móc vào TranDau):
    ///  • Máy chủ: mỗi trận gieo xúc xắc megalodon (1/42), hẹn giờ xuất hiện giữa trận; định kỳ cho cá mập cắn tàu thủng nặng.
    ///  • Máy khách: cảnh vật chỉ để ngắm, không đồng bộ — đàn cá heo nhảy theo tàu, cá voi xanh / cá nhà táng trồi lên phun nước
    ///    rồi lặn khoe đuôi, cá voi trắng ở vùng nước nông quanh đảo, vây cá mập lượn quanh tàu đang cháy/chìm.
    ///    Mật độ thấp; điện thoại còn ít hơn; xa camera thì tắt hình.</summary>
    public class SinhVatQuanLy : MonoBehaviour
    {
        void Update()
        {
            float dt = Time.deltaTime;
            LichMayChu(dt);
            if (!Application.isBatchMode && !SinhVat.TatCanh) Canh(dt);
        }

        // ═════════════ máy chủ: lịch tấn công
        byte ttCu = 255;
        bool coMega, daTha;
        float giayMega, demCaMap;

        void LichMayChu(float dt)
        {
            var nm = NetworkManager.Singleton;
            var td = TranDau.I;
            if (nm == null || !nm.IsServer || td == null || !td.IsSpawned || SinhVat.PrefabMang == null) { ttCu = 255; return; }
            byte tt = td.trangThai.Value;
            if (tt == 1 && ttCu != 1)
            {   // trận vừa bắt đầu: gieo một lần cho cả trận
                daTha = false; demCaMap = 0;
                coMega = SinhVat.EpMegalodon || Random.value < SinhVat.TiLeMegalodon;
                giayMega = SinhVat.EpMegalodon ? SinhVat.GiayEpMegalodon
                         : TranDau.ThoiGianTran * Random.Range(SinhVat.SomNhat, SinhVat.MuonNhat);
                if (coMega) Debug.Log($"[PH] trận này có MEGALODON ở giây {giayMega:F0}");
            }
            ttCu = tt;
            if (tt != 1) return;

            float daDanh = TranDau.ThoiGianTran - td.dongHo.Value;
            if (coMega && !daTha && daDanh >= giayMega && SinhVatMang.Megalodon == null)
            {
                var mt = MucTieuMegalodon();
                if (mt != null) { SinhVatMang.Tao(LoaiSinhVat.Megalodon, mt); daTha = true; }
            }

            demCaMap += dt;
            if (demCaMap >= SinhVat.ChuKyCaMap)
            {
                demCaMap = 0;
                foreach (var s in ShipNet.TatCa)
                {
                    if (s == null || s.chim.Value || !s.IsSpawned || SinhVatMang.DangBiTanCong(s)) continue;
                    bool thungNang = s.TiLeMau < SinhVat.NguongCaMap;
                    bool ep = SinhVat.EpCaMap && (s.chay.Value || s.TiLeMau < 0.618f);
                    if ((thungNang || ep) && Random.value < (SinhVat.EpCaMap ? 1 : SinhVat.TiLeCaMap))
                    {
                        SinhVatMang.Tao(LoaiSinhVat.CaMap, s);
                        break;   // mỗi chu kỳ tối đa một con
                    }
                }
            }
        }

        /// <summary>Megalodon thích tàu còn khỏe (≥ 38,2% máu) để không "kết liễu" ai; khi thử (-megalodon) thì nhắm tàu của chủ phòng.</summary>
        static ShipNet MucTieuMegalodon()
        {
            int song = 0;
            var khoe = new List<ShipNet>();
            ShipNet bat = null;
            foreach (var s in ShipNet.TatCa)
            {
                if (s == null || s.chim.Value || !s.IsSpawned) continue;
                song++; bat = s;
                if (s.TiLeMau >= 0.382f) khoe.Add(s);
            }
            if (song < 2) return null;
            if (SinhVat.EpMegalodon && ShipNet.CuaToi != null && !ShipNet.CuaToi.chim.Value) return ShipNet.CuaToi;
            return khoe.Count > 0 ? khoe[Random.Range(0, khoe.Count)] : bat;
        }

        // ═════════════ máy khách: cảnh vật
        class Con
        {
            public LoaiSinhVat loai;
            public Transform t, bong;
            public SinhVatHinh.MoHinh mh;
            public int trangThai, chiSo;
            public float moc, hen, yaw, pitch, y, goc;
            public Vector3 p, v;
            public ShipNet tau;
            public bool coMat, luot;
        }

        readonly List<Con> caHeo = new(), caVoi = new(), beluga = new(), caMap = new();
        bool daTao;
        ShipNet tauCaHeo;
        float henDoiTau;
        MaterialPropertyBlock mpb;
        Camera cam;
        Vector3 tieuDiem;

        Con TaoCon(LoaiSinhVat loai, int i, bool bong)
        {
            var g = new GameObject("SinhVat_" + loai + "_" + i);
            g.transform.SetParent(transform, false);
            var c = new Con { loai = loai, t = g.transform, chiSo = i, mh = SinhVatHinh.Tao(loai, g.transform), trangThai = -1 };
            if (bong) c.bong = SinhVatHinh.TaoBong(transform);
            c.mh.Hien(false);
            return c;
        }

        void TaoHet()
        {
            daTao = true;
            mpb = new MaterialPropertyBlock();
            bool dt = Game.LaDienThoai;
            for (int i = 0; i < (dt ? 3 : 5); i++) caHeo.Add(TaoCon(LoaiSinhVat.CaHeo, i, false));
            if (dt) caVoi.Add(TaoCon(Random.value < 0.618f ? LoaiSinhVat.CaVoiXanh : LoaiSinhVat.CaNhaTang, 0, false));
            else { caVoi.Add(TaoCon(LoaiSinhVat.CaVoiXanh, 0, false)); caVoi.Add(TaoCon(LoaiSinhVat.CaNhaTang, 1, false)); }
            for (int i = 0; i < (dt ? 1 : 2); i++) beluga.Add(TaoCon(LoaiSinhVat.CaVoiTrang, i, false));
            for (int i = 0; i < (dt ? 2 : 3); i++) caMap.Add(TaoCon(LoaiSinhVat.CaMap, i, false));
            SinhVat.LamNong();
        }

        void Canh(float dt)
        {
            cam = Camera.main;
            if (cam == null) return;
            if (!daTao) TaoHet();
            // tiêu điểm: tàu của tôi, không thì điểm trên mặt biển trước camera
            var toi = ShipNet.CuaToi;
            if (toi != null && !toi.chim.Value) tieuDiem = toi.transform.position;
            else
            {
                Vector3 f = cam.transform.forward;
                float k = f.y < -0.05f ? Mathf.Min(-cam.transform.position.y / f.y, 420) : 420;
                tieuDiem = cam.transform.position + f * k; tieuDiem.y = 0;
            }
            CaHeo(dt);
            foreach (var c in caVoi) CaVoi(c, dt);
            foreach (var c in beluga) Beluga(c, dt);
            CaMap(dt);
        }

        float XaCam(Vector3 p) => (p - cam.transform.position).magnitude;

        static bool GanDao(Vector3 p, float le)
        {
            if (TheGioi.I == null) return false;
            foreach (var d in TheGioi.I.daos) { Vector3 k = p - d.tam; k.y = 0; if (k.magnitude < d.r + le) return true; }
            return false;
        }

        static bool TrongBanDo(Vector3 p) => Mathf.Abs(p.x) < BangTau.NuaBanDo * 1.236f && Mathf.Abs(p.z) < BangTau.NuaBanDo * 1.236f;

        void Dat(Con c, float hienXa = 1100)
        {
            bool hien = XaCam(c.p) < hienXa;
            c.mh.Hien(hien);
            if (hien)
            {
                c.t.SetPositionAndRotation(new Vector3(c.p.x, c.y, c.p.z), Quaternion.Euler(c.pitch, c.yaw, 0));
                c.mh.CapNhatBong(c.y);   // bóng in hình con vật trên mặt biển khi nó bơi dưới nước
            }
        }

        // ───────────── đàn cá heo bơi trước mũi tàu, thay nhau nhảy khỏi mặt nước
        void CaHeo(float dt)
        {
            if (tauCaHeo == null || !tauCaHeo.IsSpawned || tauCaHeo.chim.Value || Time.time > henDoiTau)
            {
                ShipNet chon = ShipNet.CuaToi != null && !ShipNet.CuaToi.chim.Value ? ShipNet.CuaToi : null;
                if (chon == null)
                {
                    float gan = float.MaxValue;
                    foreach (var s in ShipNet.TatCa)
                        if (s != null && !s.chim.Value && s.IsSpawned) { float d = (s.transform.position - tieuDiem).sqrMagnitude; if (d < gan) { gan = d; chon = s; } }
                }
                if (chon != tauCaHeo)
                {
                    foreach (var c in caHeo) c.trangThai = -1;   // đổi tàu: đàn xuất hiện lại cạnh tàu mới
                    if (chon != null && chon == ShipNet.CuaToi)
                        SinhVat.Bao("Đàn cá heo đang bơi theo tàu bạn!", LoaiSinhVat.CaHeo, 0, chon.transform.position, true, "caheo", 262);
                }
                tauCaHeo = chon; henDoiTau = Time.time + 68;
            }
            var tau = tauCaHeo;
            if (tau == null) { foreach (var c in caHeo) c.mh.Hien(false); return; }

            var S = tau.S;
            Vector3 vTau = tau.VanToc; vTau.y = 0;
            float tocTau = vTau.magnitude;
            foreach (var c in caHeo)
            {
                int i = c.chiSo;
                float ben = i % 2 == 0 ? 1 : -1;
                Vector3 cb;
                if (tocTau > 2.618f)   // tàu chạy: bơi đùa trước mũi, hai bên
                    cb = new Vector3(ben * (S.B * 0.618f + 2.618f + 1.618f * (i % 3)), 0, S.L * 0.5f + 4.236f + (i / 2) * 4.236f)
                       + new Vector3(Mathf.Sin(Time.time * 0.618f + i) * 1.618f, 0, Mathf.Sin(Time.time * 0.382f + i * 2) * 2.618f);
                else
                {   // tàu đứng: lượn vòng quanh
                    float g = Time.time * 0.236f + i * 1.2566f, R = S.L * 0.618f + 6.854f + i * 1.618f;
                    cb = new Vector3(Mathf.Cos(g) * R, 0, Mathf.Sin(g) * R);
                }
                Vector3 dich = tau.transform.position + tau.transform.rotation * cb; dich.y = 0;
                if (c.trangThai < 0 || (c.p - dich).sqrMagnitude > 262 * 262)
                {
                    c.p = dich - tau.transform.forward * 26; c.v = vTau; c.trangThai = 0; c.hen = Time.time + Random.Range(1.618f, 6.854f);
                    c.yaw = tau.transform.eulerAngles.y;
                }
                Vector3 vMong = (dich - c.p) * 0.618f + vTau;
                vMong = Vector3.ClampMagnitude(vMong, Mathf.Max(tocTau * 1.618f, 6.854f));
                c.v = Vector3.Lerp(c.v, vMong, 1 - Mathf.Exp(-dt * 1.618f));
                c.p += c.v * dt;
                float vNgang = Mathf.Max(c.v.magnitude, 0.5f);
                if (c.v.sqrMagnitude > 0.25f) c.yaw = Mathf.LerpAngle(c.yaw, Mathf.Atan2(c.v.x, c.v.z) * Mathf.Rad2Deg, dt * 4.236f);

                const float T = 1.236f, H = 2.618f, Day = -0.786f;
                bool hien = XaCam(c.p) < 682;
                if (c.trangThai == 0)
                {   // bơi sát mặt nước (ẩn dưới nước đục)
                    c.y = Day - 0.382f + Mathf.Sin(Time.time * 2.618f + i) * 0.26f;
                    c.pitch = Mathf.Sin(Time.time * 2.618f + i + 1.57f) * 6.8f;
                    if (Time.time >= c.hen)
                    {
                        c.trangThai = 1; c.moc = Time.time;
                        if (hien) { HieuUng.CotNuoc(new Vector3(c.p.x, 0, c.p.z), 0.382f); if (Random.value < 0.382f) SinhVat.Phat("keu", c.p, 0.618f); }
                    }
                }
                else
                {   // nhảy: đường parabol, đầu ngóc theo vận tốc
                    float u = (Time.time - c.moc) / T;
                    c.y = Day + (H - Day) * 4 * u * (1 - u);
                    float vy = (H - Day) * 4 * (1 - 2 * u) / T;
                    c.pitch = -Mathf.Atan2(vy, vNgang) * Mathf.Rad2Deg;
                    if (u >= 1)
                    {
                        c.trangThai = 0; c.hen = Time.time + Random.Range(2.618f, 11f);
                        if (hien) HieuUng.CotNuoc(new Vector3(c.p.x, 0, c.p.z), 0.382f);
                    }
                }
                c.mh.DatBoi(c.trangThai == 1 ? 4.236f : 6.854f);
                Dat(c, 682);
            }
        }

        // ───────────── cá voi xanh / cá nhà táng: lặn → trồi → thở (phun nước) → lặn khoe đuôi
        void CaVoi(Con c, float dt)
        {
            var d = c.mh.dang; float L = d.L;
            const int Lan = 0, Troi = 1, Tho = 2, LanXuong = 3;
            if (c.trangThai < 0 || (c.trangThai == Lan && (c.p - tieuDiem).magnitude > 1100))
            {   // đặt lại ở vành 420–682 m quanh tiêu điểm, tránh đảo
                for (int k = 0; k < 16; k++)
                {
                    float g = Random.value * Mathf.PI * 2, r = Random.Range(420f, 682f);
                    c.p = tieuDiem + new Vector3(Mathf.Cos(g), 0, Mathf.Sin(g)) * r; c.p.y = 0;
                    if (!GanDao(c.p, L * 1.618f) && TrongBanDo(c.p)) break;
                }
                c.yaw = Random.value * 360; c.trangThai = Lan; c.moc = Time.time; c.hen = Random.Range(6.854f, 26f); c.luot = false;
                var toi = ShipNet.CuaToi;
                if (toi != null && !toi.chim.Value && Random.value < 0.618f)
                {   // lướt ngầm ngang qua dưới tàu của người chơi: chỉ thấy bóng khổng lồ trôi qua
                    Vector3 huong = Quaternion.Euler(0, Random.Range(-60f, 60f), 0) * toi.transform.right * (Random.value < 0.5f ? 1 : -1);
                    Vector3 diem = tieuDiem - huong * 162; diem.y = 0;
                    if (!GanDao(diem, L * 1.618f) && TrongBanDo(diem))
                    {
                        c.p = diem; c.yaw = Mathf.Atan2(huong.x, huong.z) * Mathf.Rad2Deg; c.luot = true; c.hen = 78;
                    }
                }
            }
            float tg = Time.time - c.moc;
            float toc = c.luot ? 4.236f : c.loai == LoaiSinhVat.CaVoiXanh ? 2.618f : 2f;
            if (!c.luot) c.yaw += Mathf.Sin(Time.time * 0.0618f + c.chiSo * 2) * dt * 6.854f;
            else if (XaCam(c.p) < 420 && (c.p - tieuDiem).magnitude < 42)
                SinhVat.Bao(c.loai == LoaiSinhVat.CaVoiXanh ? "Bóng cá voi xanh khổng lồ lướt qua dưới tàu!" : "Bóng cá nhà táng lướt qua dưới tàu!",
                            c.loai, 0, c.p, true, "bongvoi", 68);
            Vector3 f = Quaternion.Euler(0, c.yaw, 0) * Vector3.forward;
            if (GanDao(c.p + f * L, L * 0.618f)) c.yaw += dt * 26;   // né đảo
            c.p += f * toc * dt;
            float ySau = -L * 0.236f, yMat = -L * 0.05f;
            switch (c.trangThai)
            {
                case Lan:
                    c.y = c.luot ? -L * 0.16f : ySau; c.pitch = 0;
                    if (tg >= c.hen) { c.trangThai = Troi; c.moc = Time.time; c.luot = false; }
                    break;
                case Troi:
                {
                    float u = Mathf.Clamp01(tg / 2.618f);
                    c.y = Mathf.Lerp(ySau, yMat, Mathf.SmoothStep(0, 1, u)); c.pitch = -10 * Mathf.Sin(u * Mathf.PI);
                    if (u >= 1) { c.trangThai = Tho; c.moc = Time.time; c.coMat = false; Phun(c); }
                    break;
                }
                case Tho:
                    c.y = yMat + Mathf.Sin(Time.time * 0.618f) * 0.16f; c.pitch = Mathf.Sin(Time.time * 0.618f) * 1.618f;
                    if (tg >= 3.4f && !c.coMat) { c.coMat = true; Phun(c); }
                    if (tg >= 6.854f) { c.trangThai = LanXuong; c.moc = Time.time; }
                    break;
                default:
                {   // chúi đầu xuống, đuôi nhô cao khỏi mặt nước rồi chìm hẳn
                    float u = Mathf.Clamp01(tg / 4.236f);
                    c.pitch = 26 * Mathf.Sin(u * Mathf.PI * 0.75f);
                    c.y = Mathf.Lerp(yMat, ySau * 1.618f, u * u);
                    if (u >= 1) { c.trangThai = Lan; c.moc = Time.time; c.hen = Random.Range(16f, 42f); }
                    break;
                }
            }
            c.mh.DatBoi(d.tanSo);
            Dat(c);
        }

        void Phun(Con c)
        {
            var d = c.mh.dang;
            Vector3 lo = c.t.position + c.t.forward * d.L * 0.3f + Vector3.up * (d.cao[2] * d.L);
            float xa = XaCam(lo);
            if (xa > 1100) return;
            HieuUng.CotNuoc(new Vector3(lo.x, Mathf.Max(lo.y, 0.5f), lo.z), c.loai == LoaiSinhVat.CaVoiXanh ? 0.618f : 0.42f);
            SinhVat.Phat("phun", lo, 0.618f);
            if (xa < 682)
                SinhVat.Bao(c.loai == LoaiSinhVat.CaVoiXanh ? "Cá voi xanh trồi lên phun nước!" : "Cá nhà táng trồi lên thở!",
                            c.loai, 0, lo, false, "cavoi", 68);
        }

        // ───────────── cá voi trắng: tung tăng ở vùng nước nông quanh đảo gần nhất
        void Beluga(Con c, float dt)
        {
            if (TheGioi.I == null || TheGioi.I.daos.Count == 0) { c.mh.Hien(false); return; }
            if (c.trangThai < 0 || Time.time > c.hen)
            {   // chọn đảo gần tiêu điểm
                float gan = float.MaxValue; int chon = 0;
                for (int i = 0; i < TheGioi.I.daos.Count; i++)
                {
                    float d = (TheGioi.I.daos[i].tam - tieuDiem).sqrMagnitude;
                    if (d < gan) { gan = d; chon = i; }
                }
                c.trangThai = chon; c.hen = Time.time + 26;
                if (c.goc == 0) c.goc = Random.value * Mathf.PI * 2 + c.chiSo * 2.4f;
            }
            var dao = TheGioi.I.daos[Mathf.Clamp(c.trangThai, 0, TheGioi.I.daos.Count - 1)];
            float R = dao.r + 16 + c.chiSo * 6.854f;
            c.goc += 2.618f / R * dt * (c.chiSo % 2 == 0 ? 1 : -1);
            Vector3 moi = dao.tam + new Vector3(Mathf.Cos(c.goc), 0, Mathf.Sin(c.goc)) * R; moi.y = 0;
            Vector3 h = moi - c.p;
            if (h.sqrMagnitude > 1e-4f && h.sqrMagnitude < 68 * 68) c.yaw = Mathf.Atan2(h.x, h.z) * Mathf.Rad2Deg;
            c.p = moi;
            // trồi lưng trắng lên mỗi 6,854 s, 2,618 s trên mặt nước
            float chu = (Time.time + c.chiSo * 3.4f) % 6.854f;
            float len = chu < 2.618f ? Mathf.Sin(chu / 2.618f * Mathf.PI) : 0;
            c.y = Mathf.Lerp(-1.618f, -0.236f, len);
            c.pitch = -len * 6.8f * Mathf.Cos(chu / 2.618f * Mathf.PI);
            c.mh.DatBoi(c.mh.dang.tanSo);
            Dat(c, 682);
            if (len > 0.5f && XaCam(c.p) < 420)
                SinhVat.Bao("Cá voi trắng tung tăng ở vùng nước nông gần đảo.", LoaiSinhVat.CaVoiTrang, 0, c.p, false, "beluga", 262);
        }

        // ───────────── vây cá mập lượn quanh tàu đang cháy hoặc đang chìm
        readonly List<ShipNet> tauMoi = new();
        void CaMap(float dt)
        {
            tauMoi.Clear();
            foreach (var s in ShipNet.TatCa)
            {
                if (s == null || !s.IsSpawned) continue;
                bool chim = s.chim.Value && s.thoiDiemChim > 0 && Time.time - s.thoiDiemChim < 26;
                if ((s.chay.Value && !s.chim.Value) || chim) tauMoi.Add(s);
            }
            for (int k = 0; k < caMap.Count; k++)
            {
                var c = caMap[k];
                ShipNet tau = tauMoi.Count > 0 ? tauMoi[k % tauMoi.Count] : null;
                if (tau != c.tau)
                {
                    c.tau = tau;
                    if (tau != null)
                    {
                        c.goc = Random.value * Mathf.PI * 2; c.moc = Time.time; c.y = -4.236f;
                        if (tau == ShipNet.CuaToi)
                            SinhVat.Bao("Vây cá mập lượn quanh tàu bạn… dập lửa đi!", LoaiSinhVat.CaMap, 1, tau.transform.position, true, "camapToi", 68);
                        else if (XaCam(tau.transform.position) < 682)
                            SinhVat.Bao($"Vây cá mập lượn quanh {tau.ten.Value}…", LoaiSinhVat.CaMap, 0, tau.transform.position, false, "camap", 68);
                    }
                }
                if (c.tau == null)
                {   // không còn mồi: lặn mất
                    c.y = Mathf.MoveTowards(c.y, -6.854f, dt * 1.618f);
                    if (c.y <= -6.8f) { c.mh.Hien(false); continue; }
                    Dat(c, 682);
                    continue;
                }
                var S = c.tau.S; float Ls = c.mh.dang.L;
                float R = S.L * 0.5f + 6.854f + k * 4.236f, chieu = k % 2 == 0 ? 1 : -1;
                c.goc += 4.236f / R * dt * chieu;
                Vector3 tam = c.tau.transform.position;
                c.p = tam + new Vector3(Mathf.Cos(c.goc), 0, Mathf.Sin(c.goc)) * R;
                Vector3 tiep = new Vector3(-Mathf.Sin(c.goc), 0, Mathf.Cos(c.goc)) * chieu;
                c.yaw = Mathf.Atan2(tiep.x, tiep.z) * Mathf.Rad2Deg;
                c.y = Mathf.MoveTowards(c.y, -Ls * 0.12f + Mathf.Sin(Time.time * 1.618f + k) * 0.16f, dt * 1.618f);   // vây lưng nhô khỏi nước
                c.pitch = 0;
                c.mh.DatBoi(c.mh.dang.tanSo);
                Dat(c, 682);
            }
        }
    }
}
