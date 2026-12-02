using Unity.Collections;
using Unity.Netcode;
using UnityEngine;

namespace PhaoHam
{
    /// <summary>Sinh vật tấn công tàu (megalodon, cá mập). Máy chủ điều khiển vị trí (NetworkTransform), quyết định cú cắn,
    /// sát thương, bị bắn đuổi; máy khách chỉ vẽ: bóng đen, âm trầm, rung, há hàm, té nước, tàu lắc.
    /// Chu trình: BáoTrước (bóng đen lớn dần) → Vọt (lao lên cắn) → Rơi → [Lượn vây quanh, có thể bị bắn] → … → Lặn đi.</summary>
    [DefaultExecutionOrder(100)]
    public class SinhVatMang : NetworkBehaviour
    {
        public const byte BaoTruoc = 1, Vot = 2, Roi = 3, Luon = 4, Lan = 5;

        public NetworkVariable<byte> loaiNV = new(), phaNV = new();
        public NetworkVariable<ulong> mucTieuNV = new();
        public NetworkVariable<double> mocPhaNV = new();

        /// <summary>Megalodon đang có mặt (mỗi lúc tối đa một con).</summary>
        public static SinhVatMang Megalodon;
        static readonly System.Collections.Generic.List<SinhVatMang> dangCo = new();

        LoaiSinhVat Loai => (LoaiSinhVat)loaiNV.Value;
        bool LaMega => Loai == LoaiSinhVat.Megalodon;
        DangSinhVat D;
        float L;

        // thời lượng mỗi pha (giây, theo φ)
        float ThoiLuong(byte pha) => LaMega
            ? pha switch { BaoTruoc => 2.618f, Vot => 1.0f, Roi => 1.618f, Luon => 11f, _ => 6.854f }
            : pha switch { BaoTruoc => 2.618f, Vot => 0.786f, Roi => 1.0f, Luon => 0f, _ => 4.236f };

        float TgPha => (float)(NetworkManager.ServerTime.Time - mocPhaNV.Value);

        // ───────────── máy chủ
        ShipNet mucTieu;
        Vector3 benMan = Vector3.right, diemDau, huongVot;
        float mauMat, gocLuon, yawLuon;
        int soLanCan;
        bool daCan;
        BoxCollider vo;

        /// <summary>Máy chủ: thả một sinh vật tấn công tàu `tau`. Trả về null nếu thiếu prefab.</summary>
        public static SinhVatMang Tao(LoaiSinhVat loai, ShipNet tau)
        {
            var pf = SinhVat.PrefabMang;
            if (pf == null || tau == null) return null;
            var d = SinhVatHinh.Dang(loai);
            Vector3 ben = Random.value < 0.5f ? tau.transform.right : -tau.transform.right;
            Vector3 p = tau.transform.position + ben * (tau.S.B + d.L) - tau.transform.forward * d.L * 0.618f;
            p.y = loai == LoaiSinhVat.Megalodon ? -d.L * 0.382f : -d.L * 0.12f;
            var go = Instantiate(pf, p, Quaternion.LookRotation(tau.transform.forward));
            var sv = go.GetComponent<SinhVatMang>();
            sv.loaiNV.Value = (byte)loai;
            sv.mucTieuNV.Value = tau.NetworkObjectId;
            sv.phaNV.Value = BaoTruoc;
            sv.mocPhaNV.Value = NetworkManager.Singleton.ServerTime.Time;
            sv.benMan = ben;
            go.GetComponent<NetworkObject>().Spawn(true);
            Debug.Log($"[PH] {d.ten} tấn công {tau.ten.Value}");
            return sv;
        }

        public static bool DangBiTanCong(ShipNet tau)
        {
            foreach (var s in dangCo) if (s != null && s.mucTieuNV.Value == tau.NetworkObjectId && s.phaNV.Value != Lan) return true;
            return false;
        }

        public override void OnNetworkSpawn()
        {
            dangCo.Add(this);
            D = SinhVatHinh.Dang(Loai); L = D.L;
            if (LaMega) Megalodon = this;
            if (IsServer)
            {
                vo = gameObject.AddComponent<BoxCollider>();
                float r = 0, c = 0;
                for (int i = 0; i < D.rong.Length; i++) { r = Mathf.Max(r, D.rong[i]); c = Mathf.Max(c, D.cao[i]); }
                vo.size = new Vector3(r * 2.2f * L, (c * 2 + D.vayLungCao) * L, L * 0.9f);
                vo.center = new Vector3(0, D.vayLungCao * 0.5f * L, 0);
                mucTieu = TimTau(mucTieuNV.Value);
            }
            if (!Application.isBatchMode)
            {
                mh = SinhVatHinh.Tao(Loai, transform);
                bong = SinhVatHinh.TaoBong(null);
                mpbBong = new MaterialPropertyBlock();
                phaNV.OnValueChanged += KhiDoiPha;
                KhiDoiPha(0, phaNV.Value);
            }
        }

        public override void OnNetworkDespawn()
        {
            dangCo.Remove(this);
            if (Megalodon == this) Megalodon = null;
            phaNV.OnValueChanged -= KhiDoiPha;
            if (bong != null) Destroy(bong.gameObject);
        }

        ShipNet TimTau(ulong id)
        {
            if (NetworkManager == null || !NetworkManager.SpawnManager.SpawnedObjects.TryGetValue(id, out var no) || no == null) return null;
            return no.GetComponent<ShipNet>();
        }

        void DatPha(byte p)
        {
            phaNV.Value = p;
            mocPhaNV.Value = NetworkManager.ServerTime.Time;
            daCan = false;
            if (vo != null) vo.enabled = p != Lan && p != BaoTruoc;
        }

        ShipNet ChonMucTieuMoi()
        {
            ShipNet tot = null; float gan = float.MaxValue;
            foreach (var s in ShipNet.TatCa)
            {
                if (s == null || s.chim.Value || !s.IsSpawned) continue;
                float d = (s.transform.position - transform.position).sqrMagnitude * (s == mucTieu ? 2.618f : 1);   // ưu tiên tàu khác
                if (d < gan) { gan = d; tot = s; }
            }
            return tot;
        }

        void Update()
        {
            if (IsServer) MayChu(Time.deltaTime);
            if (!Application.isBatchMode && mh != null) Ve();
        }

        void MayChu(float dt)
        {
            float tg = TgPha, T = ThoiLuong(phaNV.Value), u = Mathf.Clamp01(tg / Mathf.Max(T, 0.01f));
            var td = TranDau.I;
            if (phaNV.Value != Lan && (td == null || td.trangThai.Value != 1)) { DatPha(Lan); return; }   // hết trận → lặn đi
            if (mucTieu != null && (!mucTieu.IsSpawned || mucTieu.chim.Value)) mucTieu = null;
            Vector3 p = transform.position;

            switch (phaNV.Value)
            {
                case BaoTruoc:
                {
                    if (mucTieu == null) { DatPha(Lan); return; }
                    Transform tt = mucTieu.transform;
                    // bơi ngầm tới sát mạn tàu, đón đầu theo hướng tàu chạy
                    Vector3 dich = tt.position + mucTieu.VanToc * 0.618f + benMan * (mucTieu.S.B * 0.5f + L * 0.236f);
                    dich.y = LaMega ? -L * 0.382f : -L * 0.12f;
                    transform.position = Vector3.Lerp(p, dich, 1 - Mathf.Exp(-dt * 1.618f));
                    Vector3 h = dich - p; h.y = 0;
                    if (h.sqrMagnitude > 1) transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.LookRotation(h), dt * 2.618f);
                    if (tg >= T) { diemDau = transform.position; huongVot = PhangTruoc(); DatPha(Vot); }
                    break;
                }
                case Vot:
                {
                    if (mucTieu == null) { diemDau = transform.position; DatPha(Roi); return; }
                    Transform tt = mucTieu.transform;
                    Vector3 toi = tt.position - diemDau; toi.y = 0;
                    huongVot = toi.sqrMagnitude > 0.01f ? toi.normalized : PhangTruoc();
                    // đầu (cách tâm 0,4 L) chạm mép mạn tàu ở độ cao mạn khô
                    Vector3 mep = tt.position - huongVot * mucTieu.S.B * 0.42f + Vector3.up * mucTieu.S.fb;
                    float ngoc = Mathf.Lerp(0, LaMega ? 55 : 42, u);
                    var q = Quaternion.LookRotation(huongVot) * Quaternion.Euler(-ngoc, 0, 0);
                    Vector3 cuoi = mep - (q * Vector3.forward) * L * 0.4f;
                    float e = 1 - (1 - u) * (1 - u) * (1 - u);
                    transform.SetPositionAndRotation(Vector3.Lerp(diemDau, cuoi, e), q);
                    if (!daCan && u >= 0.618f) { daCan = true; Can(); }
                    if (tg >= T) { diemDau = transform.position; DatPha(Roi); }
                    break;
                }
                case Roi:
                {
                    // ngả ra sau rơi ầm xuống nước
                    float ngoc = Mathf.Lerp(LaMega ? 55 : 42, -26, u);
                    var q = Quaternion.LookRotation(huongVot) * Quaternion.Euler(-ngoc, 0, 0);
                    Vector3 cuoi = diemDau - huongVot * L * 0.382f; cuoi.y = -L * 0.236f;
                    transform.SetPositionAndRotation(Vector3.Lerp(diemDau, cuoi, u * u), q);
                    if (tg >= T)
                    {
                        bool conLuot = LaMega && soLanCan < SinhVat.SoLanCanToiDa && mauMat < SinhVat.MauMegalodon;
                        if (conLuot)
                        {
                            Vector3 tam = mucTieu != null ? mucTieu.transform.position : transform.position;
                            Vector3 r = transform.position - tam; r.y = 0;
                            gocLuon = Mathf.Atan2(r.z, r.x);
                            yawLuon = transform.eulerAngles.y;
                            DatPha(Luon);
                        }
                        else DatPha(Lan);
                    }
                    break;
                }
                case Luon:
                {
                    // lượn vòng quanh tàu, vây lưng nhô khỏi mặt nước — lúc này bắn trúng được
                    Vector3 tam = mucTieu != null ? mucTieu.transform.position : p;
                    float R = (mucTieu != null ? mucTieu.S.L * 0.5f : 26) + L * 0.618f;
                    gocLuon += 10f / R * dt;
                    Vector3 dich = tam + new Vector3(Mathf.Cos(gocLuon), 0, Mathf.Sin(gocLuon)) * R;
                    bool tauGan = false;   // tàu khác chạy ngang qua → lặn sâu tránh xuyên thân tàu
                    foreach (var s in ShipNet.TatCa)
                        if (s != null && s.IsSpawned && !s.chim.Value && s != mucTieu)
                        {
                            Vector3 k = s.transform.position - p; k.y = 0;
                            if (k.magnitude < s.S.L * 0.618f + L * 0.5f) { tauGan = true; break; }
                        }
                    dich.y = tauGan ? -L * 0.236f : -L * 0.09f;
                    Vector3 moi = Vector3.Lerp(p, dich, 1 - Mathf.Exp(-dt * 1.618f));
                    Vector3 h = moi - p; h.y = 0;
                    if (h.sqrMagnitude > 1e-4f) yawLuon = Mathf.LerpAngle(yawLuon, Mathf.Atan2(h.x, h.z) * Mathf.Rad2Deg, dt * 2.618f);
                    transform.SetPositionAndRotation(moi, Quaternion.Euler(0, yawLuon, 0));
                    if (tg >= T)
                    {
                        var moiMt = ChonMucTieuMoi();
                        if (moiMt != null)
                        {
                            mucTieu = moiMt; mucTieuNV.Value = moiMt.NetworkObjectId;
                            benMan = Vector3.Dot(transform.position - moiMt.transform.position, moiMt.transform.right) > 0 ? moiMt.transform.right : -moiMt.transform.right;
                            DatPha(BaoTruoc);
                        }
                        else DatPha(Lan);
                    }
                    break;
                }
                default:   // Lặn đi rồi biến mất
                {
                    Vector3 f = PhangTruoc();
                    Vector3 moi = p + f * 10f * dt;
                    moi.y = Mathf.Lerp(p.y, -L * 0.618f, 1 - Mathf.Exp(-dt * 1.0f));
                    transform.SetPositionAndRotation(moi, Quaternion.Slerp(transform.rotation, Quaternion.LookRotation(f) * Quaternion.Euler(16, 0, 0), dt * 1.618f));
                    if (tg >= T && IsSpawned) NetworkObject.Despawn(true);
                    break;
                }
            }
        }

        Vector3 PhangTruoc()
        {
            Vector3 f = transform.forward; f.y = 0;
            return f.sqrMagnitude > 1e-4f ? f.normalized : Vector3.forward;
        }

        void Can()
        {
            if (mucTieu == null) return;
            soLanCan++;
            bool chay = Random.value < (LaMega ? SinhVat.ChayMegalodon : SinhVat.ChayCaMap);
            bool thung = LaMega && Random.value < SinhVat.ThungMegalodon;
            float dmg = mucTieu.NhanCanSinhVat(LaMega ? SinhVat.CanMegalodon : SinhVat.CanCaMap, chay, thung);
            Vector3 dau = transform.position + transform.forward * L * 0.4f;
            Debug.Log($"[PH] {D.ten} cắn {mucTieu.ten.Value}: −{dmg:F0}{(chay ? ", cháy" : "")} (lần {soLanCan})");
            CanRpc(mucTieu.NetworkObjectId, dmg, dau, mucTieu.ten.Value);
        }

        /// <summary>Máy chủ: đạn trúng thân sinh vật (gọi từ QuanLyDan). Đủ sát thương thì nó bỏ chạy sớm.</summary>
        public void NhanDan(DanMayChu d, Vector3 diem)
        {
            if (!IsServer || phaNV.Value == Lan) return;
            mauMat += d.satThuong;
            ulong ai = d.chu != null ? d.chu.NetworkObjectId : 0;
            TrungRpc(d.id, diem, d.satThuong, ai);
            float mau = LaMega ? SinhVat.MauMegalodon : SinhVat.MauCaMap;
            if (mauMat >= mau)
            {
                Debug.Log($"[PH] {D.ten} bị bắn đuổi đi ({mauMat:F0} sát thương)");
                DatPha(Lan);
                BiDuoiRpc(d.chu != null ? d.chu.ten.Value : new FixedString64Bytes("hạm đội"));
            }
        }

        // ───────────── máy khách (hình ảnh, âm thanh)
        SinhVatHinh.MoHinh mh;
        Transform bong;
        MaterialPropertyBlock mpbBong;
        ShipNet tauLac;
        float hetLac, lacManh, henTeNuoc = -1;

        bool LaTauToi(ulong id) => ShipNet.CuaToi != null && ShipNet.CuaToi.NetworkObjectId == id;

        void KhiDoiPha(byte cu, byte moi)
        {
            if (Application.isBatchMode) return;
            Vector3 p = transform.position; p.y = 0;
            var tau = TimTau(mucTieuNV.Value);
            string ten = tau != null ? tau.ten.Value.ToString() : "một con tàu";
            bool toi = LaTauToi(mucTieuNV.Value);
            switch (moi)
            {
                case BaoTruoc:
                    if (LaMega)
                    {
                        SinhVat.Phat("tram", p, 1, 0.618f);
                        float gan = Camera.main != null ? (Camera.main.transform.position - p).magnitude : 999;
                        if (toi || gan < 420) SinhVat.Rung(toi ? 0.382f : 0.236f, 2.618f);
#if UNITY_ANDROID || UNITY_IOS
                        if (toi) Handheld.Vibrate();
#endif
                        SinhVat.Bao(toi ? "BÓNG ĐEN KHỔNG LỒ ngay dưới tàu bạn — MEGALODON! Bẻ lái, bắn trả!" : $"Bóng đen khổng lồ dưới nước… MEGALODON đang nhắm {ten}!",
                                    LoaiSinhVat.Megalodon, 2, p, toi);
                    }
                    else
                        SinhVat.Bao(toi ? "Vây cá mập lao thẳng tới tàu bạn!" : $"Vây cá mập lao tới {ten}…", LoaiSinhVat.CaMap, 1, p, toi);
                    break;
                case Vot:
                    HieuUng.CotNuoc(p, LaMega ? 2.618f : 0.618f);
                    VongSong.Tao(p, L * 0.236f, L * (LaMega ? 1.618f : 1f), 2.618f, LaMega ? 0.786f : 0.382f);   // nước dâng quanh chỗ vọt
                    if (LaMega) SinhVat.Phat("tram", p, 0.618f, 0.382f);
                    AmThanh.Phat("nuoc", p, LaMega ? 1.618f : 0.618f);
                    break;
                case Roi:
                    henTeNuoc = Time.time + ThoiLuong(Roi) * 0.618f;
                    break;
                case Lan:
                    if (cu == Luon || cu == Roi || cu == BaoTruoc)
                        SinhVat.Bao(LaMega ? "Megalodon đã lặn mất vào lòng biển…" : "Cá mập bỏ đi.", Loai, (byte)(LaMega ? 1 : 0), p, false);
                    break;
            }
        }

        [Rpc(SendTo.ClientsAndHost)]
        void CanRpc(ulong tauId, float dmg, Vector3 dau, FixedString64Bytes tenTau)
        {
            if (Application.isBatchMode) return;
            var tau = TimTau(tauId);
            bool toi = LaTauToi(tauId);
            HieuUng.Trung(dau, KieuTrung.Xuyen, LaMega ? 1.618f : 0.618f);
            HieuUng.CotNuoc(new Vector3(dau.x, 0, dau.z), LaMega ? 1.618f : 0.618f);
            SinhVat.Phat("can", dau, 1);
            AmThanh.Phat("trung", dau, LaMega ? 1.618f : 0.618f);
            tauLac = tau; lacManh = LaMega ? 11f : 4.236f; hetLac = Time.time + 1.618f;
            if (toi) SinhVat.Rung(LaMega ? 0.786f : 0.382f, 1.0f);
            else if (LaMega && Camera.main != null && (Camera.main.transform.position - dau).magnitude < 420) SinhVat.Rung(0.236f, 0.618f);
            VongSong.Tao(new Vector3(dau.x, 0, dau.z), L * 0.146f, L * (LaMega ? 1.0f : 0.618f), 1.618f, LaMega ? 0.618f : 0.382f);
            string ten = tenTau.ToString();
            if (dmg < 1)
            {
                SinhVat.Bao(toi ? $"{D.ten} đớp hụt tàu bạn!" : $"{D.ten} đớp hụt {ten}!", Loai, 1, dau, toi);
                return;
            }
            SinhVat.Bao(LaMega ? (toi ? $"MEGALODON cắn tàu bạn! −{dmg:F0} máu" : $"MEGALODON cắn {ten}! −{dmg:F0}")
                               : (toi ? $"Cá mập cắn tàu bạn! −{dmg:F0} máu" : $"Cá mập cắn {ten}! −{dmg:F0}"),
                        Loai, (byte)(LaMega ? 2 : 1), dau, toi);
        }

        [Rpc(SendTo.ClientsAndHost)]
        void TrungRpc(uint dan, Vector3 diem, float dmg, ulong ai)
        {
            if (QuanLyDan.I != null) QuanLyDan.I.KetThucDanHinh(dan);
            if (Application.isBatchMode) return;
            HieuUng.Trung(diem, KieuTrung.Xuyen, 1);
            AmThanh.Phat("trung", diem, 1);
            if (ShipNet.CuaToi != null && ShipNet.CuaToi.NetworkObjectId == ai && ai != 0)
            {
                GiaoDien.I?.Bang(KieuTrung.Xuyen, dmg);
                if (LaMega) SinhVat.Bao("Trúng megalodon! Bắn tiếp để đuổi nó đi!", Loai, 1, diem, true, "trungMega", 11);
            }
        }

        [Rpc(SendTo.ClientsAndHost)]
        void BiDuoiRpc(FixedString64Bytes ai)
        {
            SinhVat.Bao(LaMega ? $"Megalodon trúng đạn của {ai} và bỏ chạy!" : $"Cá mập trúng đạn của {ai} và bỏ chạy!",
                        Loai, 1, transform.position, false);
        }

        void Ve()
        {
            byte pha = phaNV.Value;
            float T = ThoiLuong(pha), tg = TgPha, u = Mathf.Clamp01(tg / Mathf.Max(T, 0.01f));
            float cam = Camera.main != null ? (Camera.main.transform.position - transform.position).magnitude : 0;
            mh.Hien(cam < 2618);

            // bơi: vọt lên thì quẫy mạnh
            mh.DatBoi(pha == Vot ? D.tanSo * 2.618f : pha == Luon || pha == BaoTruoc ? D.tanSo * 1.618f : D.tanSo);

            // há hàm: mở dần khi vọt, ngoạm đóng ở 61,8% → khớp lúc máy chủ cắn
            if (mh.ham != null)
            {
                float goc = pha switch
                {
                    Vot => u < 0.618f ? Mathf.SmoothStep(0, 42, u / 0.5f) : Mathf.Lerp(42, 0, (u - 0.618f) / 0.1f),
                    Roi => Mathf.Lerp(16, 0, u),
                    Luon => 4.236f + 4.236f * Mathf.Sin(Time.time * 1.618f),
                    _ => 0
                };
                mh.ham.localRotation = Quaternion.Euler(Mathf.Clamp(goc, 0, 42), 0, 0);
            }

            // bóng đen dưới nước
            float dam = LaMega
                ? pha switch { BaoTruoc => 0.682f * Mathf.SmoothStep(0, 1, u * 1.618f), Vot => 0.42f * (1 - u), Luon => 0.236f, Lan => 0.236f * (1 - u), _ => 0 }
                : 0;   // cá mập: chỉ bóng in hình (bên dưới)
            float phinh = LaMega && pha == BaoTruoc ? Mathf.Lerp(0.618f, 1.0f, u) : 1;   // bóng lớn dần
            SinhVatHinh.DatBong(bong, transform.position, transform.eulerAngles.y, D.rong[3] * 2.618f * L * phinh, L * 1.0f * phinh, dam, mpbBong);
            mh.CapNhatBong(transform.position.y, LaMega ? 1.618f : 1);   // bóng in đúng hình con vật lướt dưới mặt biển

            if (henTeNuoc > 0 && Time.time >= henTeNuoc)
            {
                henTeNuoc = -1;
                Vector3 p = transform.position; p.y = 0;
                HieuUng.CotNuoc(p, LaMega ? 2.618f : 0.618f);
                AmThanh.Phat("nuoc", p, LaMega ? 1.618f : 0.618f);
                if (LaMega && cam < 420) SinhVat.Rung(0.236f, 0.618f);
                VongSong.Tao(p, L * 0.236f, L * (LaMega ? 1.618f : 0.786f), 2.618f, LaMega ? 0.618f : 0.382f);
            }
        }

        void LateUpdate()
        {
            // tàu bị cắn lắc mạnh (cộng thêm sau khi ShipNet đã đặt tư thế dập dềnh trong Update)
            if (tauLac == null || Time.time >= hetLac || tauLac.model == null || tauLac.chim.Value) return;
            float k = (hetLac - Time.time) / 1.618f, t = Time.time;
            tauLac.model.localRotation *= Quaternion.Euler(Mathf.Sin(t * 26) * lacManh * 0.382f * k, 0, Mathf.Sin(t * 21) * lacManh * k);
            // tàu bị kéo trĩu xuống rồi bật lên (cộng thêm sau ShipNet.HinhTau đặt tư thế mỗi khung)
            float u = 1 - k;
            tauLac.model.localPosition += Vector3.up * (-tauLac.S.fb * (LaMega ? 0.236f : 0.09f) * Mathf.Sin(u * Mathf.PI * 1.5f) * k);
        }
    }
}
