using System.Collections.Generic;
using Unity.Netcode;
using UnityEngine;

namespace PhaoHam
{
    public class DanMayChu
    {
        public uint id; public Vector3 p, v, goc; public LoaiDan loai; public ShipNet chu;
        public float satThuong, xuyen, tamBan, chay, quangDuong, t;
    }

    /// <summary>Đạn: máy chủ mô phỏng quỹ đạo và quyết định trúng; máy khách vẽ cùng quỹ đạo
    /// (cùng công thức) và chỉ biến mất khi máy chủ báo trúng hoặc rơi xuống nước.</summary>
    public class QuanLyDan : MonoBehaviour
    {
        class DanHinh { public Vector3 p, v; public Transform t; public float co, tuoi; }

        public static QuanLyDan I;
        uint dem = 1;
        readonly List<DanMayChu> ds = new();
        readonly Dictionary<uint, DanHinh> hinh = new();
        readonly List<uint> xoa = new();
        readonly RaycastHit[] trung = new RaycastHit[16];

        void Awake() => I = this;

        public void XoaHet()
        {
            ds.Clear();
            foreach (var h in hinh.Values) TraVienDan(h.t);
            hinh.Clear();
        }

        public uint TaoDanMayChu(ShipNet chu, Vector3 goc, Vector3 v, LoaiDan loai)
        {
            var S = chu.S;
            bool ap = loai == LoaiDan.XuyenGiap, xich = loai == LoaiDan.Xich;
            var d = new DanMayChu
            {
                id = dem++, p = goc, goc = goc, v = v, loai = loai, chu = chu,
                satThuong = ap ? S.satThuongAP : xich ? S.satThuongHE * LuatChoi.XichSatThuong : S.satThuongHE,
                xuyen = ap ? S.xuyenAP : xich ? 0 : S.xuyenHE,
                tamBan = S.tamBan, chay = ap || xich ? 0 : S.chayHE
            };
            ds.Add(d);
            return d.id;
        }

        void FixedUpdate()
        {
            var nm = NetworkManager.Singleton;
            if (nm == null || !nm.IsServer) return;
            float dt = Time.fixedDeltaTime;
            for (int i = ds.Count - 1; i >= 0; i--)
            {
                var d = ds[i];
                Vector3 np = d.p + d.v * dt + 0.5f * BangTau.G * dt * dt * Vector3.down;
                d.v += BangTau.G * dt * Vector3.down;
                d.t += dt;
                Vector3 doan = np - d.p;
                Vector3 ngang = np - d.goc; ngang.y = 0;
                d.quangDuong = ngang.magnitude;
                bool het = false;
                int n = Physics.RaycastNonAlloc(d.p, doan.normalized, trung, doan.magnitude, ~0, QueryTriggerInteraction.Ignore);
                System.Array.Sort(trung, 0, n, SoKhoangCach.I);
                for (int k = 0; k < n && !het; k++)
                {
                    var h = trung[k];
                    var tau = h.collider.GetComponentInParent<ShipNet>();
                    if (tau == d.chu) continue;
                    if (tau != null) { if (tau.chim.Value) continue; tau.NhanDan(d, h.point, h.normal); het = true; }
                    else { var sv = h.collider.GetComponentInParent<SinhVatMang>(); if (sv != null) sv.NhanDan(d, h.point); het = true; } // đảo hoặc sinh vật biển
                }
                if (np.y < 0 || d.t > 26) het = true;
                if (het) ds.RemoveAt(i); else d.p = np;
            }
        }

        /// <summary>Máy chủ: có đạn của đội khác sắp rơi trong bán kính r quanh p không (bot dùng để né).</summary>
        public bool DanSapRoiGan(Vector3 p, float r, int doiMinh, float trongGiay = 6.8f)
        {
            float g = BangTau.G;
            foreach (var d in ds)
            {
                if (d.chu == null || d.chu.doi.Value == doiMinh) continue;
                // thời gian tới mặt nước: y + vy·t − g·t²/2 = 0
                float disc = d.v.y * d.v.y + 2 * g * Mathf.Max(d.p.y, 0);
                float t = (d.v.y + Mathf.Sqrt(disc)) / g;
                if (t > trongGiay) continue;
                Vector3 roi = d.p + new Vector3(d.v.x, 0, d.v.z) * t; roi.y = 0;
                Vector3 q = p; q.y = 0;
                if ((roi - q).sqrMagnitude < r * r) return true;
            }
            return false;
        }

        class SoKhoangCach : IComparer<RaycastHit>
        {
            public static readonly SoKhoangCach I = new();
            public int Compare(RaycastHit a, RaycastHit b) => a.distance.CompareTo(b.distance);
        }

        // ───────────── phần hình ảnh (máy khách)
        public void TaoDanHinh(uint id, Vector3 goc, Vector3 v, LoaiDan loai, float co, ShipNet chu)
        {
            if (Application.isBatchMode) return;
            HieuUng.LuaNong(goc, v.normalized, co);
            AmThanh.Phat("ban", goc, co);
            var g = LayVienDan(loai, co);
            g.transform.position = goc;
            g.GetComponent<TrailRenderer>().Clear();   // không kéo vệt từ chỗ cũ
            hinh[id] = new DanHinh { p = goc, v = v, t = g.transform, co = co };
            AmThanh.TheoDoiDan(g.transform, chu, co);   // móc phiên 5: tiếng đạn bay vèo qua (Doppler)
        }

        // bể viên đạn: dùng lại GameObject + vệt sáng thay vì tạo/xóa mỗi phát
        readonly List<GameObject> beDan = new();
        GameObject LayVienDan(LoaiDan loai, float co)
        {
            GameObject g = null;
            foreach (var x in beDan) if (x != null && !x.activeSelf) { g = x; break; }
            if (g == null)
            {
                g = GameObject.CreatePrimitive(PrimitiveType.Sphere);
                Destroy(g.GetComponent<Collider>());
                g.name = "Dan";
                g.GetComponent<MeshRenderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
                var t = g.AddComponent<TrailRenderer>();
                t.time = 0.42f; t.minVertexDistance = 1.6f;
                t.material = HieuUng.VatLieu("Vet");
                t.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
                beDan.Add(g);
            }
            g.transform.localScale = Vector3.one * (0.42f * co * Phi.V);
            g.GetComponent<MeshRenderer>().sharedMaterial = HieuUng.VatLieu(loai == LoaiDan.XuyenGiap ? "Dan" : "DanHE");
            var tr = g.GetComponent<TrailRenderer>();
            tr.widthCurve = new AnimationCurve(new Keyframe(0, 0.42f * co), new Keyframe(1, 0));
            var mauVet = loai == LoaiDan.XuyenGiap ? new Color(1, 0.86f, 0.5f, 0.9f) : loai == LoaiDan.Xich ? new Color(0.72f, 0.78f, 0.86f, 0.9f) : new Color(1, 0.55f, 0.3f, 0.9f);
            tr.colorGradient = HieuUng.DoiMau(mauVet, new Color(1, 1, 1, 0));
            tr.Clear();
            g.SetActive(true);
            tr.Clear();
            return g;
        }

        static void TraVienDan(Transform t)
        {
            if (t == null) return;
            t.GetComponent<TrailRenderer>().Clear();
            t.gameObject.SetActive(false);
        }

        public void KetThucDanHinh(uint id)
        {
            if (hinh.TryGetValue(id, out var h)) { TraVienDan(h.t); hinh.Remove(id); }
        }

        void Update()
        {
            if (hinh.Count == 0) return;
            float dt = Time.deltaTime;
            xoa.Clear();
            foreach (var kv in hinh)
            {
                var h = kv.Value;
                if (h.t == null) { xoa.Add(kv.Key); continue; }
                Vector3 np = h.p + h.v * dt + 0.5f * BangTau.G * dt * dt * Vector3.down;
                h.v += BangTau.G * dt * Vector3.down;
                h.tuoi += dt;
                if (Physics.Linecast(h.p, np, out var hit, TheGioi.LopDao))
                {
                    HieuUng.Trung(hit.point, KieuTrung.Dao, h.co);
                    xoa.Add(kv.Key); TraVienDan(h.t); continue;
                }
                if (np.y < 0 || h.tuoi > 26)
                {
                    var p = new Vector3(np.x, 0, np.z);
                    HieuUng.CotNuoc(p, h.co);
                    AmThanh.Phat("nuoc", p, h.co);
                    xoa.Add(kv.Key); TraVienDan(h.t); continue;
                }
                h.p = np;
                h.t.position = np;
            }
            foreach (var k in xoa) hinh.Remove(k);
        }
    }
}
