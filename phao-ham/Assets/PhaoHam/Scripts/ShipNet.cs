using System.Collections.Generic;
using Unity.Collections;
using Unity.Netcode;
using UnityEngine;

namespace PhaoHam
{
    public struct DauVao : INetworkSerializable
    {
        public sbyte ga, lai;        // ga: −1 lùi, 0 dừng, 1..4 = 1/4..hết máy · lai: −1 trái, 0, 1 phải
        public Vector3 ngam;
        public bool ban, suaChua;
        public byte dan;
        public void NetworkSerialize<T>(BufferSerializer<T> s) where T : IReaderWriter
        {
            s.SerializeValue(ref ga); s.SerializeValue(ref lai); s.SerializeValue(ref ngam);
            s.SerializeValue(ref ban); s.SerializeValue(ref suaChua); s.SerializeValue(ref dan);
        }
    }

    public class Thap
    {
        public Transform thap, nong, mieng;
        public Quaternion q0, n0;      // tư thế nghỉ (so với thân tàu / so với tháp)
        public Vector3 trucNgang;      // trục ngóc nòng, trong không gian tháp
        public float yawNghi, yaw, ngoc, lech = 999, nap, cung = 150;
        public bool trongCung;
    }

    /// <summary>Một con tàu. Máy chủ mô phỏng và quyết định mọi thứ (chống gian lận);
    /// máy khách chỉ gửi phím bấm + điểm ngắm và vẽ lại.</summary>
    public class ShipNet : NetworkBehaviour
    {
        public static readonly List<ShipNet> TatCa = new();
        public static ShipNet CuaToi;
        const float SaiSoBan = 1.6f;

        public NetworkVariable<byte> lop = new(), doi = new(), danNV = new();
        public NetworkVariable<FixedString64Bytes> ten = new();
        public NetworkVariable<int> goiCap = new();
        public NetworkVariable<float> hp = new(), tocDoNV = new();
        public NetworkVariable<Vector3> ngam = new();
        public NetworkVariable<bool> chay = new(), chim = new(), laBotNV = new();
        public NetworkVariable<sbyte> gaNV = new();
        public NetworkVariable<double> mocSuaChua = new();   // giờ máy chủ khi sửa chữa sẵn sàng

        public ThongSo S;
        public readonly List<Thap> thaps = new();
        public Transform model;
        public BoxCollider than;
        public bool tuLai;                 // máy chủ lái (bot, hoặc người chơi bật tự lái để thử)
        public float thoiDiemChim = -1;

        // phía máy chủ
        DauVao vao;
        float tocDo, laiHienTai, thoiGianChay, nhipBot;
        ShipNet nguoiDot;
        NaoBot nao;
        public Vector3 VanToc { get; private set; }
        Vector3 viTriTruoc;

        TrailRenderer vet; ParticleSystem lua; Transform hinhLua;

        public bool LaCuaToi => IsOwner && !laBotNV.Value;
        public float TiLeMau => S == null ? 0 : Mathf.Clamp01(hp.Value / S.hp);

        public override void OnNetworkSpawn()
        {
            TatCa.Add(this);
            S = BangTau.ApDung(lop.Value, goiCap.Value);
            DungModel();
            if (IsServer)
            {
                hp.Value = S.hp;
                vao.ga = 0; vao.ngam = transform.position + transform.forward * S.tamBan * 0.618f;
                ngam.Value = vao.ngam;
                if (tuLai) nao = new NaoBot(this);
            }
            if (LaCuaToi) { CuaToi = this; DieuKhien.I?.KhiCoTau(this); }
            viTriTruoc = transform.position;
            chim.OnValueChanged += (a, b) => { if (b) KhiChim(); };
            Debug.Log($"[PH] spawn {ten.Value} lớp {S.ten} đội {doi.Value} chủ {OwnerClientId}{(LaCuaToi ? " (của tôi)" : "")}");
        }

        public override void OnNetworkDespawn()
        {
            TatCa.Remove(this);
            if (CuaToi == this) CuaToi = null;
        }

        static Transform Tim(Transform t, string ten)
        {
            if (t.name == ten) return t;
            foreach (Transform c in t) { var r = Tim(c, ten); if (r != null) return r; }
            return null;
        }

        public static readonly Color[] MauDoi = { new Color(0.20f, 0.62f, 0.98f), new Color(0.98f, 0.32f, 0.26f) };

        /// <summary>Sọc buồm và cờ mang màu đội: nhìn là biết bạn hay thù.</summary>
        public static void ToMauDoi(Transform goc, int doi)
        {
            foreach (var r in goc.GetComponentsInChildren<Renderer>())
            {
                var ms = r.materials;
                foreach (var mm in ms)
                    if (mm.name.Contains("Team_Stripe") || mm.name.Contains("Team_Flag"))
                    {
                        var c = doi >= 0 && doi < 2 ? MauDoi[doi] : new Color(0.98f, 0.76f, 0.22f);
                        var mc = mm.name.Contains("Stripe") ? Color.Lerp(c, Color.white, 0.236f) : c;
                        mm.SetColor("_BaseColor", mc); mm.SetColor("_EmissionColor", mc * 0.382f);
                    }
                r.materials = ms;
            }
        }

        void DungModel()
        {
            var pf = Resources.Load<GameObject>("Tau/" + S.model);
            var m = Instantiate(pf, transform);
            m.name = "Model";
            m.transform.localPosition = Vector3.zero;
            m.transform.localRotation = Quaternion.identity;
            model = m.transform;
            if (!Application.isBatchMode) ToMauDoi(model, doi.Value);
            Quaternion trongTau = Quaternion.Inverse(transform.rotation);
            for (int i = 0; ; i++)
            {
                var t = Tim(model, "Cannon_" + i);
                if (t == null) break;
                var n = Tim(t, "Cannon_" + i + "_Barrel"); var mi = n != null ? Tim(n, "Cannon_" + i + "_Muzzle") : null;
                if (n == null || mi == null) { Debug.LogError("[PH] model thiếu nòng/đầu nòng pháo " + i); break; }
                var th = new Thap { thap = t, nong = n, mieng = mi };
                th.q0 = trongTau * t.rotation;
                th.n0 = Quaternion.Inverse(t.rotation) * n.rotation;
                Vector3 nongTau = trongTau * (mi.position - n.position);
                th.yawNghi = Mathf.Atan2(nongTau.x, nongTau.z) * Mathf.Rad2Deg;
                float lechMan = Mathf.Abs(Mathf.DeltaAngle(th.yawNghi, 0));
                th.cung = lechMan > 45 && lechMan < 135 ? 62 : 150;   // pháo mạn: phải quay mạn về phía địch
                Vector3 b = Quaternion.Inverse(t.rotation) * (mi.position - n.position).normalized;
                Vector3 u = Quaternion.Inverse(t.rotation) * transform.up;
                th.trucNgang = Vector3.Cross(u, b).normalized;
                thaps.Add(th);
            }
            than = gameObject.AddComponent<BoxCollider>();
            than.size = new Vector3(S.B, S.fb * 2.6f, S.L * 0.96f);
            than.center = new Vector3(0, S.fb * 0.3f, 0);

            if (!Application.isBatchMode)
            {
                var g = new GameObject("Vet");
                g.transform.SetParent(transform, false);
                var sv = Tim(model, "socket_wake_particles");
                g.transform.position = sv != null ? sv.position + Vector3.up * 0.1f : transform.position - transform.forward * S.L * 0.5f;
                vet = g.AddComponent<TrailRenderer>();
                vet.time = 6.8f; vet.minVertexDistance = 2.6f;
                vet.widthCurve = new AnimationCurve(new Keyframe(0, S.B * 0.618f), new Keyframe(1, S.B * 2.6f));
                vet.colorGradient = HieuUng.DoiMau(new Color(1, 1, 1, 0.55f), new Color(1, 1, 1, 0));
                vet.material = HieuUng.VatLieu("Vet");
                vet.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
                vet.alignment = LineAlignment.TransformZ;
                g.transform.localRotation = Quaternion.Euler(90, 0, 0);
            }
        }

        // ───────────────────────── mỗi khung hình (mọi máy)
        void Update()
        {
            float dt = Time.deltaTime;
            Vector3 diemNgam = LaCuaToi && DieuKhien.I != null ? DieuKhien.I.diemNgam : ngam.Value;
            if (!chim.Value) CapNhatThap(diemNgam, dt);
            foreach (var th in thaps) th.nap = Mathf.Max(0, th.nap - dt);

            if (model != null)
            {
                if (chim.Value)
                {
                    float t = Time.time - thoiDiemChim;
                    model.localPosition = new Vector3(0, -Mathf.Min(t, 26) * S.fb * 0.162f, 0);
                    model.localRotation = Quaternion.Euler(Mathf.Min(t * 1.6f, 16), 0, Mathf.Min(t * 2.6f, 26));
                }
                else
                {
                    float t = Time.time * (6.8f / S.L) + NetworkObjectId;
                    model.localPosition = new Vector3(0, Mathf.Sin(t * 2.6f) * 0.16f, 0);
                    model.localRotation = Quaternion.Euler(Mathf.Sin(t * 1.6f) * 0.62f, 0, Mathf.Sin(t) * 1.6f);
                }
            }
            if (vet != null) vet.emitting = !chim.Value && tocDoNV.Value > 1.6f;
            HieuUngLua();

            if (IsServer) VanToc = (transform.position - viTriTruoc) / Mathf.Max(dt, 1e-4f);
            else VanToc = Vector3.Lerp(VanToc, (transform.position - viTriTruoc) / Mathf.Max(dt, 1e-4f), 0.1f);
            viTriTruoc = transform.position;
        }

        void HieuUngLua()
        {
            if (Application.isBatchMode) return;
            if (chay.Value && !chim.Value && lua == null)
            {
                lua = HieuUng.TaoLua(transform, new Vector3(0, S.fb * 1.6f, S.L * 0.1f), S.B);
            }
            else if ((!chay.Value || chim.Value) && lua != null)
            {
                lua.Stop(true, ParticleSystemStopBehavior.StopEmitting);
                Destroy(lua.gameObject, 4); lua = null;
            }
        }

        void CapNhatThap(Vector3 diem, float dt)
        {
            foreach (var th in thaps)
            {
                Vector3 d = transform.InverseTransformPoint(diem) - transform.InverseTransformPoint(th.thap.position);
                float yawCan = Mathf.Atan2(d.x, d.z) * Mathf.Rad2Deg;
                float rel = Mathf.DeltaAngle(th.yawNghi, yawCan);
                th.trongCung = Mathf.Abs(rel) <= th.cung;
                th.yaw = Mathf.MoveTowards(th.yaw, th.trongCung ? rel : 0, S.xoayThap * dt);   // ngoài cung bắn: về tư thế nghỉ
                th.lech = th.trongCung ? Mathf.Abs(rel - th.yaw) : 999;
                th.thap.rotation = transform.rotation * Quaternion.AngleAxis(th.yaw, Vector3.up) * th.q0;

                Vector3 dich = KepTam(th.mieng.position, diem);
                DanDao.Goc(th.mieng.position, dich, S.vDan, out float goc);
                th.ngoc = Mathf.MoveTowards(th.ngoc, Mathf.Clamp(goc, -5, 32), 26 * dt);
                th.nong.rotation = th.thap.rotation * Quaternion.AngleAxis(-th.ngoc, th.trucNgang) * th.n0;
            }
        }

        public Vector3 KepTam(Vector3 tu, Vector3 diem)
        {
            Vector3 d = diem - tu; d.y = 0;
            if (d.magnitude > S.tamBan) { d = d.normalized * S.tamBan; return new Vector3(tu.x + d.x, 0, tu.z + d.z); }
            return diem;
        }

        // ───────────────────────── nhập liệu
        [Rpc(SendTo.Server, Delivery = RpcDelivery.Unreliable)]
        public void DauVaoRpc(DauVao v, RpcParams p = default)
        {
            if (p.Receive.SenderClientId != OwnerClientId || laBotNV.Value || tuLai) return;
            v.ga = (sbyte)Mathf.Clamp(v.ga, -1, 4); v.lai = (sbyte)Mathf.Clamp(v.lai, -1, 1);
            if (!float.IsFinite(v.ngam.x) || !float.IsFinite(v.ngam.z)) return;
            vao = v;
        }

        // ───────────────────────── mô phỏng máy chủ
        void FixedUpdate()
        {
            if (!IsServer || !IsSpawned) return;
            float dt = Time.fixedDeltaTime;
            var td = TranDau.I;
            bool danh = td != null && td.trangThai.Value == 1;

            if (nao != null && !chim.Value && danh && (nhipBot -= dt) <= 0) { nhipBot = 0.26f; vao = nao.NghiRa(); }
            if (chim.Value) { tocDo = Mathf.MoveTowards(tocDo, 0, S.giaToc * dt); tocDoNV.Value = tocDo; return; }

            ngam.Value = vao.ngam;
            gaNV.Value = vao.ga;
            DiChuyen(danh ? vao.ga : 0, danh ? vao.lai : 0, dt);

            if (danh)
            {
                if (vao.dan != danNV.Value && vao.dan <= 1)
                {
                    danNV.Value = vao.dan;
                    foreach (var th in thaps) th.nap = S.napDan;   // đổi đạn = nạp lại từ đầu
                    DoiDanRpc(vao.dan);
                }
                if (vao.ban) BanNeuSan();
                if (vao.suaChua && chay.Value && NetworkManager.ServerTime.Time >= mocSuaChua.Value)
                {
                    chay.Value = false; thoiGianChay = 0;
                    mocSuaChua.Value = NetworkManager.ServerTime.Time + 68;
                }
            }
            if (chay.Value)
            {
                thoiGianChay -= dt;
                TruMau(S.hp * 0.0031f * dt, nguoiDot);
                if (thoiGianChay <= 0) chay.Value = false;
            }
        }

        void DiChuyen(int ga, int lai, float dt)
        {
            float muc = ga >= 0 ? S.tocDo * ga / 4f : -S.tocDo * 0.382f;
            tocDo = Mathf.MoveTowards(tocDo, muc, S.giaToc * dt);
            laiHienTai = Mathf.MoveTowards(laiHienTai, lai, dt / 1.618f);           // bánh lái cần thời gian bẻ
            float hieuLuc = Mathf.Max(0.236f, Mathf.Clamp01(Mathf.Abs(tocDo) / (S.tocDo * 0.618f)));
            float quay = S.quay * laiHienTai * hieuLuc * (tocDo >= 0 ? 1 : -1);
            transform.rotation = Quaternion.Euler(0, transform.eulerAngles.y + quay * dt, 0);

            Vector3 truoc = transform.position;
            Vector3 sau = truoc + transform.forward * tocDo * dt;
            // va đảo: dừng lại
            Vector3 mui = sau + transform.forward * (S.L * 0.5f * Mathf.Sign(tocDo == 0 ? 1 : tocDo));
            if (Physics.CheckSphere(new Vector3(mui.x, 0.5f, mui.z), S.B * 0.5f, TheGioi.LopDao))
            { sau = truoc; tocDo = -tocDo * 0.236f; }
            // va tàu khác: đẩy nhau ra
            foreach (var o in TatCa)
            {
                if (o == this || o.chim.Value) continue;
                Vector3 d = sau - o.transform.position; d.y = 0;
                float r = (S.L + o.S.L) * 0.2f;
                if (d.magnitude < r && d.sqrMagnitude > 1e-4f) { sau += d.normalized * (r - d.magnitude) * 0.5f; tocDo *= 0.9f; }
            }
            float gioiHan = BangTau.NuaBanDo - S.L;
            sau.x = Mathf.Clamp(sau.x, -gioiHan, gioiHan); sau.z = Mathf.Clamp(sau.z, -gioiHan, gioiHan); sau.y = 0;
            transform.position = sau;
            tocDoNV.Value = tocDo;
        }

        void BanNeuSan()
        {
            for (int i = 0; i < thaps.Count; i++)
            {
                var th = thaps[i];
                if (th.nap > 0 || !th.trongCung || th.lech > SaiSoBan) continue;
                th.nap = S.napDan;
                Vector3 dich0 = KepTam(th.mieng.position, vao.ngam);
                Vector3 huong = dich0 - th.mieng.position; huong.y = 0;
                float kc = huong.magnitude; huong.Normalize();
                Vector3 ngang = Vector3.Cross(Vector3.up, huong);
                float r = S.tan * Mathf.Max(kc, 100) / S.tamBan;
                var loai = (LoaiDan)danNV.Value;
                for (int k = 0; k < S.soNong; k++)
                {
                    Vector2 tan = Random.insideUnitCircle * r;
                    Vector3 dich = dich0 + ngang * tan.x + huong * tan.y * Phi.V;   // tản dọc dài hơn ngang
                    Vector3 goc = th.mieng.position + ngang * ((k - (S.soNong - 1) * 0.5f) * 0.42f * S.coDan);
                    DanDao.Goc(goc, dich, S.vDan, out float ang);
                    Vector3 h = dich - goc; h.y = 0; h.Normalize();
                    Vector3 v = (h * Mathf.Cos(ang * Mathf.Deg2Rad) + Vector3.up * Mathf.Sin(ang * Mathf.Deg2Rad)) * S.vDan;
                    uint id = QuanLyDan.I.TaoDanMayChu(this, goc, v, loai);
                    BanRpc(id, (byte)i, goc, v, (byte)loai);
                }
            }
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
            Vector3 cucBo = transform.InverseTransformPoint(diem);
            Vector3 nCucBo = transform.InverseTransformDirection(phapTuyen);
            float giap, heSo = 1;
            if (Mathf.Abs(cucBo.z) > S.L * 0.32f) { giap = S.giapMui; heSo = 0.382f; }   // mũi/đuôi: mỏng nhưng ít trúng chỗ hiểm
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
            else
            {
                if (d.xuyen >= giap) { k = KieuTrung.NoManh; dmg = d.satThuong * heSo; }
                else { k = KieuTrung.NoManhNho; dmg = d.satThuong * 0.236f; }
                if (!chay.Value && Random.value < d.chay) { chay.Value = true; thoiGianChay = 26; nguoiDot = d.chu; }
            }
            TrungRpc(d.id, diem, (byte)k, dmg, d.chu != null ? d.chu.NetworkObjectId : 0);
            TruMau(dmg, d.chu);
        }

        /// <summary>Sinh vật biển (megalodon, cá mập) cắn tàu — chỉ máy chủ gọi. Mất `tiLe` × máu tối đa nhưng
        /// không bao giờ tự đánh chìm: giữ lại ≥ SinhVat.MauGiuLai (9%) máu. Có thể gây cháy (lửa thì vẫn có thể làm chìm).</summary>
        public float NhanCanSinhVat(float tiLe, bool gayChay)
        {
            if (!IsServer || chim.Value) return 0;
            float san = Mathf.Min(hp.Value, S.hp * SinhVat.MauGiuLai);
            float dmg = Mathf.Max(0, Mathf.Min(S.hp * tiLe, hp.Value - san));
            hp.Value -= dmg;
            if (gayChay && !chay.Value) { chay.Value = true; thoiGianChay = 26; nguoiDot = null; }
            return dmg;
        }

        void TruMau(float dmg, ShipNet ai)
        {
            if (dmg <= 0 || chim.Value) return;
            float that = Mathf.Min(dmg, hp.Value);
            hp.Value -= that;
            if (ai != null && ai.doi.Value != doi.Value) TranDau.I?.GhiSatThuong(ai, that);
            if (hp.Value <= 0.5f)
            {
                hp.Value = 0; chim.Value = true; chay.Value = false;
                than.enabled = false;
                TranDau.I?.GhiChim(ai, this);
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

        void KhiChim()
        {
            thoiDiemChim = Time.time;
            if (than != null) than.enabled = false;
            if (!Application.isBatchMode) { HieuUng.NoTo(transform.position + Vector3.up * S.fb, S.L); AmThanh.Phat("no", transform.position, 1.6f); }
        }
    }
}
