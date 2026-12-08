using Unity.Netcode;
using Unity.Netcode.Components;
using UnityEngine;

namespace PhaoHam
{
    /// <summary>Phần CHIẾN ĐẤU của tàu (phiên lối chơi): bắn (tản đạn động, cả mạn/so le, đạn xích),
    /// trúng đạn, hư hại bộ phận (lái/máy/kho đạn/thủng), cháy, sửa chữa, kỹ năng chủ động, hồi sinh.
    /// Máy chủ quyết định mọi thứ; máy khách chỉ đọc NetworkVariable + gọi YeuCau().</summary>
    public partial class ShipNet
    {
        // ───────────────────────── đồng bộ (máy chủ ghi, mọi máy đọc)
        public NetworkVariable<byte> hong = new();               // cờ BoPhan đang hỏng
        public NetworkVariable<byte> cheDoBan = new();           // CheDoBan
        public NetworkVariable<byte> soXich = new();             // đạn xích còn lại
        public NetworkVariable<bool> napXich = new();            // đang nạp đạn xích
        public NetworkVariable<float> doTan = new(1f);           // hệ số tản hiện tại 0,618 … 1,618
        public NetworkVariable<double> sanKN1 = new(), sanKN2 = new();   // giờ máy chủ kỹ năng sẵn sàng
        public NetworkVariable<double> hetKN1 = new(), hetKN2 = new();   // giờ máy chủ kỹ năng hết hiệu lực
        public NetworkVariable<double> dinhViDen = new();        // bị Cá Voi địch định vị tới lúc nào
        public NetworkVariable<Vector3> viTriKhoi = new();       // tâm màn khói (Cá Heo)
        public NetworkVariable<float> mauCoTheHoi = new();       // phần máu Sửa nhanh có thể hồi
        public NetworkVariable<int> diemTran = new();            // điểm đóng góp trong trận (bảng điểm)
        public NetworkVariable<byte> hoiSinhConLai = new();      // số lần hồi sinh còn lại (tùy chế độ)

        /// <summary>Máy khách: một bộ phận vừa hỏng (HUD / âm thanh).</summary>
        public static event System.Action<ShipNet, BoPhan> KhiHongBoPhan;
        /// <summary>Máy khách: tàu vừa dùng kỹ năng k (0/1).</summary>
        public static event System.Action<ShipNet, int> KhiDungKyNang;

        // ───────────────────────── chỉ máy chủ
        ThongSo S0;                       // thông số gốc; S.tocDo/quay/giaToc bị chỉnh tạm (tăng tốc, hỏng máy…)
        float mauLai, mauMay, conKetLai, conMayHong, conThung, conCham, nhipSoLe, hoiDaDung, tanHT = 1;
        float yawTruoc, gocNgamTruoc, xoayNgamTB;
        float laiKet; bool khoDanDaNo;
        ShipNet nguoiThung;
        double khienDen;                  // vừa hồi sinh: miễn sát thương tới lúc này
        float choHanhDong;                // chống spam RPC hành động (tối đa ~10 lần/s)
        public ShipNet NguoiDinhVi { get; private set; }

        double Gio => NetworkManager != null ? NetworkManager.ServerTime.Time : 0;

        void KhoiTaoChienDau()
        {
            S0 = S.Sao();
            if (IsServer)
            {
                mauLai = S.hp * LuatChoi.MauBanhLai; mauMay = S.hp * LuatChoi.MauMay;
                soXich.Value = (byte)Mathf.Clamp(S.soXich, 0, 255);
                doTan.Value = 1; tanHT = 1;
                yawTruoc = transform.eulerAngles.y;
            }
            hong.OnValueChanged += (a, b) =>
            {
                int moi = b & ~a;
                if (moi == 0) return;
                if ((moi & (int)BoPhan.KhoDan) != 0 && !Application.isBatchMode)
                { HieuUng.NoTo(transform.position + Vector3.up * S.fb, S.L * 0.618f); AmThanh.Phat("no", transform.position, 1.618f); }
                for (int bit = 1; bit <= 8; bit <<= 1) if ((moi & bit) != 0) KhiHongBoPhan?.Invoke(this, (BoPhan)bit);
            };
            sanKN1.OnValueChanged += (a, b) => { if (b > a + 0.5) KhiDungKyNang?.Invoke(this, 0); };
            sanKN2.OnValueChanged += (a, b) => { if (b > a + 0.5) KhiDungKyNang?.Invoke(this, 1); };
            chim.OnValueChanged += (a, b) => { if (a && !b) KhiHoiSinh(); };
        }

        // ───────────────────────── API công khai cho HUD / điều khiển (mọi máy)
        public KyNang KyNangCua(int k) => LuatChoi.Lay(lop.Value, k);
        public float HoiConLai(int k) => Mathf.Max(0, (float)((k == 0 ? sanKN1 : sanKN2).Value - Gio));
        public float TiLeHoi(int k) { var kn = KyNangCua(k); return kn.hoi <= 0 ? 0 : Mathf.Clamp01(HoiConLai(k) / kn.hoi); }
        public bool DangHieuLuc(int k) => (k == 0 ? hetKN1 : hetKN2).Value > Gio;
        public float HieuLucConLai(int k) => Mathf.Max(0, (float)((k == 0 ? hetKN1 : hetKN2).Value - Gio));
        public bool Hong(BoPhan b) => (hong.Value & (byte)b) != 0;
        public bool DangBiDinhVi => dinhViDen.Value > Gio;
        public bool DangThaKhoi => lop.Value == 0 && DangHieuLuc(1);
        public float SuaChuaConLai => Mathf.Max(0, (float)(mocSuaChua.Value - Gio));
        public CheDoBan CheDoBanHienTai => (CheDoBan)cheDoBan.Value;

        bool KN(MaKyNang m)
        {
            for (int k = 0; k < 2; k++) if (KyNangCua(k).ma == m && DangHieuLuc(k)) return true;
            return false;
        }

        /// <summary>Tàu này có đang bị khói của đồng đội nó che với người nhìn ở vị trí tu không.</summary>
        public bool BiKhoiChe(Vector3 tu)
        {
            if (DangBiDinhVi || chim.Value) return false;
            Vector3 p = transform.position;
            if (KhoangNgang(p, tu) < LuatChoi.KhoiLoRa) return false;
            foreach (var o in TatCa)
                if (o.doi.Value == doi.Value && o.DangThaKhoi && KhoangNgang(p, o.viTriKhoi.Value) < LuatChoi.BanKinhKhoi) return true;
            return false;
        }

        static float KhoangNgang(Vector3 a, Vector3 b) { a.y = 0; b.y = 0; return (a - b).magnitude; }

        /// <summary>Máy khách gọi (bàn phím / nút cảm ứng): kỹ năng, đổi chế độ bắn, nạp xích.</summary>
        public void YeuCau(HanhDong h)
        {
            if (IsSpawned && !chim.Value) HanhDongRpc((byte)h);
        }

        [Rpc(SendTo.Server)]
        void HanhDongRpc(byte h, RpcParams p = default)
        {
            if (p.Receive.SenderClientId != OwnerClientId || laBotNV.Value || tuLai || h > 3) return;
            if (Time.unscaledTime < choHanhDong) return;            // chống spam: bỏ gói dồn dập
            choHanhDong = Time.unscaledTime + 0.1f;
            ThucHien((HanhDong)h);
        }

        /// <summary>Máy chủ thực hiện hành động (bot gọi thẳng).</summary>
        public void ThucHien(HanhDong h)
        {
            if (!IsServer || chim.Value) return;
            var td = TranDau.I;
            if (h == HanhDong.DoiCheDoBan) { cheDoBan.Value = (byte)(1 - cheDoBan.Value); return; }
            if (td == null || td.trangThai.Value != 1) return;
            switch (h)
            {
                case HanhDong.KyNang1: DungKyNang(0); break;
                case HanhDong.KyNang2: DungKyNang(1); break;
                case HanhDong.NapXich:
                    if (!napXich.Value && soXich.Value == 0) return;
                    napXich.Value = !napXich.Value;
                    foreach (var th in thaps) th.nap = S.napDan;   // đổi đạn = nạp lại từ đầu
                    DoiDanRpc(0);
                    break;
            }
        }

        void DungKyNang(int k)
        {
            var kn = KyNangCua(k);
            double now = Gio;
            var san = k == 0 ? sanKN1 : sanKN2;
            var het = k == 0 ? hetKN1 : hetKN2;
            if (now < san.Value) return;
            switch (kn.ma)
            {
                case MaKyNang.ManKhoi:
                    viTriKhoi.Value = transform.position;
                    break;
                case MaKyNang.DinhVi:
                    int so = 0;
                    foreach (var o in TatCa)
                    {
                        if (o.doi.Value == doi.Value || o.chim.Value) continue;
                        if (KhoangNgang(o.transform.position, transform.position) > S.tamBan * LuatChoi.DinhViTam) continue;
                        o.dinhViDen.Value = now + kn.keoDai; o.NguoiDinhVi = this; so++;
                    }
                    if (so == 0) return;   // không có ai trong tầm: không tốn hồi chiêu
                    break;
                case MaKyNang.SuaNhanh:
                    bool coSua = SuaChuaHet();
                    float hoi = Mathf.Min(Mathf.Min(mauCoTheHoi.Value, S.hp * LuatChoi.SuaNhanhToiDa),
                                          Mathf.Min(S.hp * LuatChoi.HoiToiDaTran - hoiDaDung, S.hp - hp.Value));
                    if (hoi > 0) { hp.Value += hoi; mauCoTheHoi.Value -= hoi; hoiDaDung += hoi; }
                    if (!coSua && hoi <= 0) return;
                    break;
            }
            san.Value = now + kn.hoi;
            het.Value = now + kn.keoDai;
            TuThu.SoKyNang++;
        }

        /// <summary>Dập lửa, bịt thủng, sửa lái + máy. Trả về true nếu có gì để sửa.</summary>
        bool SuaChuaHet()
        {
            int canSua = (int)(BoPhan.BanhLai | BoPhan.May | BoPhan.Thung);
            bool co = chay.Value || (hong.Value & canSua) != 0 || conCham > 0;
            chay.Value = false; thoiGianChay = 0; conCham = 0;
            hong.Value = (byte)(hong.Value & ~canSua);
            mauLai = S.hp * LuatChoi.MauBanhLai; mauMay = S.hp * LuatChoi.MauMay;
            return co;
        }

        void DatHong(BoPhan b) => hong.Value = (byte)(hong.Value | (byte)b);
        void BoHong(BoPhan b) => hong.Value = (byte)(hong.Value & ~(byte)b);

        // ───────────────────────── mô phỏng máy chủ (gọi từ FixedUpdate)
        void HanCheDiChuyen(float dt)
        {
            float toc = 1, quay = 1, gia = 1;
            if (Hong(BoPhan.May)) toc *= LuatChoi.MayHongToc;
            if (Hong(BoPhan.Thung)) toc *= LuatChoi.ThungToc;
            if (conCham > 0) toc *= LuatChoi.XichCham;
            if (KN(MaKyNang.TangToc)) { toc *= LuatChoi.TangTocToc; quay *= LuatChoi.TangTocLai; gia *= Phi.V; }
            S.tocDo = S0.tocDo * toc; S.quay = S0.quay * quay; S.giaToc = S0.giaToc * gia;
        }

        void ChienDauMayChu(float dt, bool danh)
        {
            double now = Gio;
            CapNhatTan(dt);
            if (nhipSoLe > 0) nhipSoLe -= dt;
            if (danh)
            {
                if (vao.dan != danNV.Value && vao.dan <= 1)
                {
                    danNV.Value = vao.dan; napXich.Value = false;
                    foreach (var th in thaps) th.nap = S.napDan;   // đổi đạn = nạp lại từ đầu
                    DoiDanRpc(vao.dan);
                }
                if (vao.ban) BanNeuSan();
                if (vao.suaChua && now >= mocSuaChua.Value && SuaChuaHet()) mocSuaChua.Value = now + LuatChoi.HoiSuaChua;
            }
            if (chay.Value)
            {
                thoiGianChay -= dt;
                TruMau(S.hp * LuatChoi.ChayMauGiay * dt, nguoiDot, true);
                if (thoiGianChay <= 0) chay.Value = false;
            }
            if (Hong(BoPhan.Thung))
            {
                conThung -= dt;
                TruMau(S.hp * LuatChoi.ThungMauGiay * dt, nguoiThung, true);
                if (conThung <= 0) BoHong(BoPhan.Thung);
            }
            if (Hong(BoPhan.BanhLai) && (conKetLai -= dt) <= 0) { BoHong(BoPhan.BanhLai); mauLai = S.hp * LuatChoi.MauBanhLai * 0.618f; }
            if (Hong(BoPhan.May) && (conMayHong -= dt) <= 0) { BoHong(BoPhan.May); mauMay = S.hp * LuatChoi.MauMay * 0.618f; }
            if (conCham > 0) conCham -= dt;
        }

        /// <summary>Tản đạn động: giữ ngắm ổn định → co về 0,618; tàu quay gắt / vẩy ngắm → nở tới 1,618.</summary>
        void CapNhatTan(float dt)
        {
            float yaw = transform.eulerAngles.y;
            float quayGoc = Mathf.Abs(Mathf.DeltaAngle(yawTruoc, yaw)) / dt; yawTruoc = yaw;
            Vector3 hn = vao.ngam - transform.position;
            float gn = Mathf.Atan2(hn.x, hn.z) * Mathf.Rad2Deg;
            float xoay = Mathf.Abs(Mathf.DeltaAngle(gocNgamTruoc, gn)) / dt; gocNgamTruoc = gn;
            xoayNgamTB = Mathf.Lerp(xoayNgamTB, xoay, 1 - Mathf.Exp(-dt * 6.8f));   // ngắm gửi 20 lần/s → làm mượt
            float muc = LuatChoi.TanMin
                      + Mathf.Clamp01(quayGoc / Mathf.Max(S0.quay, 0.1f)) * 0.618f
                      + Mathf.Clamp01((xoayNgamTB - 6.8f) / 26f) * 0.618f;
            if (KN(MaKyNang.BanChum)) muc = LuatChoi.TanMin;
            float t = tanHT;
            if (muc > t) t = Mathf.MoveTowards(t, muc, dt * 2.618f);
            else t = muc + (t - muc) * Mathf.Exp(-dt / LuatChoi.TanCoLai);
            tanHT = Mathf.Clamp(t, LuatChoi.TanMin, LuatChoi.TanMax);
            if (Mathf.Abs(tanHT - doTan.Value) > 0.01f) doTan.Value = tanHT;
        }

        /// <summary>Hệ số tản theo điểm ngắm: khói địch ×2,6 · mục tiêu bị định vị ×0,62 · bắn chụm ×0,62.</summary>
        public float HeSoTanTaiDiem(Vector3 diem)
        {
            float h = 1;
            if (KN(MaKyNang.BanChum)) h *= LuatChoi.BanChumTan;
            bool khoi = false, dinhVi = false;
            foreach (var o in TatCa)
            {
                if (o.doi.Value == doi.Value) continue;
                if (o.DangThaKhoi && KhoangNgang(diem, o.viTriKhoi.Value) < LuatChoi.BanKinhKhoi) khoi = true;
                if (!o.chim.Value && o.DangBiDinhVi && KhoangNgang(diem, o.transform.position) < o.S.L * Phi.V) dinhVi = true;
            }
            if (dinhVi) h *= LuatChoi.DinhViTan;
            else if (khoi) h *= LuatChoi.KhoiTan;
            return h;
        }

        /// <summary>Bán kính tản ngang (m) nếu bắn vào điểm này bây giờ — vạch ngắm dùng để vẽ vòng rơi.</summary>
        public float BanKinhTan(Vector3 tu, Vector3 diem)
        {
            float kc = Mathf.Min(KhoangNgang(tu, diem), S.tamBan);
            float r = S.tan * Mathf.Max(kc, 100) / S.tamBan * doTan.Value * HeSoTanTaiDiem(diem);
            return cheDoBan.Value == (byte)CheDoBan.SoLe ? r * LuatChoi.SoLeTan : r;
        }

        void BanNeuSan()
        {
            bool soLe = cheDoBan.Value == (byte)CheDoBan.SoLe;
            if (soLe && nhipSoLe > 0) return;
            var loai = napXich.Value ? LoaiDan.Xich : (LoaiDan)danNV.Value;
            float heSo = HeSoTanTaiDiem(vao.ngam) * (soLe ? LuatChoi.SoLeTan : 1);
            bool daBan = false;
            for (int i = 0; i < thaps.Count; i++)
            {
                var th = thaps[i];
                if (th.nap > 0 || !th.trongCung || th.lech > SaiSoBan) continue;
                if (loai == LoaiDan.Xich && soXich.Value == 0) break;
                th.nap = S.napDan;
                if (PhaoBiDaoChan(th.mieng.position)) continue;   // nòng chạm/bị đảo che: không cho bắn xuyên đảo
                Vector3 dich0 = KepTam(th.mieng.position, vao.ngam);
                Vector3 huong = dich0 - th.mieng.position; huong.y = 0;
                float kc = huong.magnitude; huong.Normalize();
                Vector3 ngang = Vector3.Cross(Vector3.up, huong);
                float r = S.tan * Mathf.Max(kc, 100) / S.tamBan * tanHT * heSo;
                for (int k = 0; k < S.soNong; k++)
                {
                    Vector2 tan = Random.insideUnitCircle * r;
                    Vector3 dich = dich0 + ngang * tan.x + huong * tan.y * Phi.V;   // tản dọc dài hơn ngang
                    Vector3 goc = th.mieng.position + ngang * ((k - (S.soNong - 1) * 0.5f) * 0.42f * S.coDan);
                    DanDao.Goc(goc, dich, S.vDan, out float ang);
                    Vector3 h = dich - goc; h.y = 0; h.Normalize();
                    Vector3 v = (h * Mathf.Cos(ang * Mathf.Deg2Rad) + Vector3.up * Mathf.Sin(ang * Mathf.Deg2Rad)) * S.vDan;
                    uint id = QuanLyDan.I.TaoDanMayChu(this, goc, v, loai);
                    TuThu.SoPhat++;
                    BanRpc(id, (byte)i, goc, v, (byte)loai);
                }
                if (loai == LoaiDan.Xich) soXich.Value--;
                daBan = true;
                if (soLe) { nhipSoLe = LuatChoi.SoLeCach; break; }   // so le: mỗi lần một khẩu
            }
            if (daBan) tanHT = Mathf.Min(LuatChoi.TanMax, tanHT + LuatChoi.TanGiat * (soLe ? 0.382f : 1));
            if (loai == LoaiDan.Xich && soXich.Value == 0) napXich.Value = false;
        }

        /// <summary>Đầu nòng nằm trong đảo, hoặc đường từ giữa tàu ra đầu nòng cắt qua đảo → pháo bị chắn.</summary>
        bool PhaoBiDaoChan(Vector3 mieng)
        {
            if (Physics.CheckSphere(mieng, 0.618f, TheGioi.LopDao, QueryTriggerInteraction.Ignore)) return true;
            Vector3 tam = transform.position; tam.y = mieng.y;
            return Physics.Linecast(tam, mieng, TheGioi.LopDao, QueryTriggerInteraction.Ignore);
        }

        [Rpc(SendTo.ClientsAndHost)]
        void BanRpc(uint id, byte thap, Vector3 goc, Vector3 v, byte loai)
        {
            if (thap < thaps.Count && !IsServer) thaps[thap].nap = S.napDan;
            QuanLyDan.I.TaoDanHinh(id, goc, v, (LoaiDan)loai, S.coDan, this);
        }

        [Rpc(SendTo.ClientsAndHost)]
        void DoiDanRpc(byte dan)
        {
            if (!IsServer) foreach (var th in thaps) th.nap = S.napDan;
        }

        // ───────────────────────── trúng đạn (máy chủ)
        public void NhanDan(DanMayChu d, Vector3 diem, Vector3 phapTuyen)
        {
            if (chim.Value) return;
            TuThu.SoTrung++;
            if (Gio < khienDen)
            {
                // vừa hồi sinh: được bảo vệ ngắn, đạn chỉ nảy
                TrungRpc(d.id, diem, (byte)KieuTrung.KhongXuyen, 0, d.chu != null ? d.chu.NetworkObjectId : 0);
                return;
            }
            Vector3 cucBo = transform.InverseTransformPoint(diem);
            Vector3 nCucBo = transform.InverseTransformDirection(phapTuyen);
            bool muiDuoi = Mathf.Abs(cucBo.z) > S.L * 0.32f;
            float giap, heSo = 1;
            if (muiDuoi) { giap = S.giapMui; heSo = 0.382f; }   // mũi/đuôi: mỏng nhưng ít trúng chỗ hiểm
            else if (nCucBo.y > 0.7f) giap = S.giapBoong;
            else giap = S.giapMan;

            float goc = Vector3.Angle(-d.v.normalized, phapTuyen);   // 0° = đánh vuông góc
            float dmg = 0; KieuTrung k;
            if (d.loai == LoaiDan.XuyenGiap)
            {
                float xuyen = d.xuyen * Mathf.Lerp(1f, 0.618f, Mathf.Clamp01(d.quangDuong / d.tamBan));
                float hieuDung = giap / Mathf.Max(Mathf.Cos(goc * Mathf.Deg2Rad), 0.1f);
                if (goc > 60) k = KieuTrung.NayDan;                        // tàu đặt chéo góc → đạn nảy
                else if (xuyen < hieuDung) k = KieuTrung.KhongXuyen;
                else if (xuyen > hieuDung * 4.236f) { k = KieuTrung.XuyenQua; dmg = d.satThuong * 0.1f; }
                else { k = KieuTrung.Xuyen; dmg = d.satThuong * heSo; }
            }
            else if (d.loai == LoaiDan.Xich)
            {
                // xích: không xuyên, quấn buồm/cột → chậm ngay + hỏng máy/buồm sau ~3 phát cùng lớp
                k = KieuTrung.NoManhNho; dmg = d.satThuong * heSo;
                conCham = LuatChoi.XichChamGiay;
                int lopChu = d.chu != null ? d.chu.lop.Value : lop.Value;
                mauMay -= S.hp * LuatChoi.MauMay * 0.382f * Phi.Mu(lopChu - lop.Value);
            }
            else
            {
                if (d.xuyen >= giap) { k = KieuTrung.NoManh; dmg = d.satThuong * heSo; }
                else { k = KieuTrung.NoManhNho; dmg = d.satThuong * 0.236f; }
                if (!chay.Value && Random.value < d.chay) { chay.Value = true; thoiGianChay = LuatChoi.ChayGiay; nguoiDot = d.chu; }
            }
            if (KN(MaKyNang.GiapTam)) dmg *= LuatChoi.GiapTamHeSo;
            if (k == KieuTrung.NayDan || k == KieuTrung.KhongXuyen) TuThu.SoNayXuyen++;

            // ── hư hại bộ phận
            if (dmg > 0)
            {
                if (cucBo.z < -S.L * 0.32f) mauLai -= dmg * Phi.V;               // trúng đuôi → bánh lái
                if (cucBo.y > S.fb * 0.9f) mauMay -= dmg;                          // trúng cao → buồm/máy
                else if (d.loai == LoaiDan.NoManh) mauMay -= dmg * 0.382f;
                if (k == KieuTrung.Xuyen && cucBo.y < S.fb * 0.15f && !Hong(BoPhan.Thung) && Random.value < LuatChoi.ThungTiLe)
                { DatHong(BoPhan.Thung); conThung = LuatChoi.ThungGiay; nguoiThung = d.chu; }
                if (k == KieuTrung.Xuyen && !muiDuoi && cucBo.y < S.fb * 0.5f && !khoDanDaNo && Random.value < LuatChoi.KhoDanTiLe)
                {
                    khoDanDaNo = true; DatHong(BoPhan.KhoDan); TuThu.SoKhoDan++;                      // kho đạn nổ: hiếm nhưng rất đau
                    dmg += S.hp * LuatChoi.KhoDanNo;
                    if (!chay.Value) { chay.Value = true; thoiGianChay = LuatChoi.ChayGiay; nguoiDot = d.chu; }
                }
            }
            if (mauLai <= 0 && !Hong(BoPhan.BanhLai))
            { DatHong(BoPhan.BanhLai); conKetLai = LuatChoi.KetLaiGiay; laiKet = st.lai; }
            if (mauMay <= 0 && !Hong(BoPhan.May))
            { DatHong(BoPhan.May); conMayHong = LuatChoi.MayHongGiay; }

            TrungRpc(d.id, diem, (byte)k, dmg, d.chu != null ? d.chu.NetworkObjectId : 0);
            TruMau(dmg, d.chu, false);
        }

        /// <summary>Trừ máu (máy chủ). ai = người gây (null: hỏa hoạn không rõ / tự phạt). dot = cháy/thủng.</summary>
        void TruMau(float dmg, ShipNet ai, bool dot)
        {
            if (dmg <= 0 || chim.Value) return;
            if (ai == this) ai = null;
            bool dongDoi = ai != null && ai.doi.Value == doi.Value;
            float that = Mathf.Min(dmg, hp.Value);
            hp.Value -= that;
            float tran = Mathf.Max(0, S.hp * LuatChoi.HoiToiDaTran - hoiDaDung);
            mauCoTheHoi.Value = Mathf.Min(tran, mauCoTheHoi.Value + that * (dot ? 1 : LuatChoi.HoiDuocTiLe));
            var td = TranDau.I;
            if (td != null && ai != null)
            {
                if (dongDoi)
                {
                    // phạt bắn đồng đội: ghi lại; quá ngưỡng thì sát thương phản lại chính người bắn
                    if (td.GhiBanDongDoi(ai, that) && !dot) ai.TruMau(that, null, false);
                }
                else td.GhiSatThuong(ai, this, that);
            }
            if (hp.Value <= 0.5f)
            {
                hp.Value = 0; chim.Value = true; chay.Value = false; hong.Value = 0;
                than.enabled = false;
                td?.GhiChim(ai, this);
            }
        }

        [Rpc(SendTo.ClientsAndHost)]
        void TrungRpc(uint id, Vector3 diem, byte kieu, float dmg, ulong ai)
        {
            QuanLyDan.I.KetThucDanHinh(id);
            var k = (KieuTrung)kieu;
            HieuUng.Trung(diem, k, S.coDan);
            AmThanh.Phat(k == KieuTrung.NayDan || k == KieuTrung.KhongXuyen ? "nay" : "trung", diem, 1);
            if (CuaToi != null && CuaToi.NetworkObjectId == ai && ai != 0) GiaoDien.I?.Bang(k, dmg);
        }

        /// <summary>Sinh vật biển (megalodon, cá mập) cắn tàu — chỉ máy chủ gọi. Mất `tiLe` × máu tối đa nhưng
        /// không bao giờ tự đánh chìm: giữ lại ≥ SinhVat.MauGiuLai (9%) máu. Có thể gây cháy (lửa thì vẫn có thể làm chìm).</summary>
        public float NhanCanSinhVat(float tiLe, bool gayChay, bool gayThung = false)
        {
            if (!IsServer || chim.Value) return 0;
            float san = Mathf.Min(hp.Value, S.hp * SinhVat.MauGiuLai);
            float dmg = Mathf.Max(0, Mathf.Min(S.hp * tiLe, hp.Value - san));
            hp.Value -= dmg;
            if (gayChay && !chay.Value) { chay.Value = true; thoiGianChay = LuatChoi.ChayGiay; nguoiDot = null; }
            if (gayThung && !Hong(BoPhan.Thung)) { DatHong(BoPhan.Thung); conThung = LuatChoi.ThungGiay; nguoiThung = null; }   // răng megalodon khoét thủng mạn
            return dmg;
        }

        // ───────────────────────── hồi sinh / người bỏ trận (máy chủ, TranDau gọi)
        public void HoiSinh(Vector3 pos, Quaternion q)
        {
            if (!IsServer) return;
            transform.SetPositionAndRotation(pos, q);
            st = stTruoc = TrangThaiDC.Tu(transform);   // vật lý mới (ShipNet.DiChuyen.cs) bắt đầu lại từ chỗ hồi sinh
            hp.Value = S.hp; chay.Value = false; hong.Value = 0; mauCoTheHoi.Value = 0;
            mauLai = S.hp * LuatChoi.MauBanhLai; mauMay = S.hp * LuatChoi.MauMay;
            conCham = 0; conThung = 0; tanHT = 1; doTan.Value = 1;
            khoDanDaNo = false; thoiGianChay = 0; yawTruoc = q.eulerAngles.y;
            vao = new DauVao { ga = 0, ngam = pos + q * Vector3.forward * S.tamBan * 0.618f, dan = danNV.Value };
            if (hoiSinhConLai.Value > 0) hoiSinhConLai.Value--;
            khienDen = Gio + LuatChoi.KhienHoiSinh;
            dinhViDen.Value = 0; NguoiDinhVi = null; napXich.Value = false;
            foreach (var th in thaps) th.nap = 0;
            if (than != null) than.enabled = true;
            chim.Value = false;
        }

        void KhiHoiSinh()
        {
            thoiDiemChim = -1;
            if (than != null) than.enabled = true;
            if (vet != null) vet.Clear();
        }

        /// <summary>Người chơi rời trận giữa chừng: bot lái thay để đội không thiếu người.</summary>
        public void ChuyenThanhBot()
        {
            if (!IsServer) return;
            laBotNV.Value = true; tuLai = true;
            nao ??= new NaoBot(this);
            vao.ban = false; vao.suaChua = false; vao.laiTho = 0; vao.lai = 0;
        }
    }
}
