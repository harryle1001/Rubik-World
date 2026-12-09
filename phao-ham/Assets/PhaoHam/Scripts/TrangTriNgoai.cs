using System.Collections.Generic;
using UnityEngine;

namespace PhaoHam
{
    /// <summary>Trang trí bằng mô hình tải từ Asset Store (danh mục <see cref="BangTaiNguyen"/>), CHỈ hình ảnh:
    /// · đồ ven bờ đảo (thùng, rương, lửa trại, dừa…) + điểm nhấn (tháp canh, xác tàu, cầu tàu, thuyền chèo, cờ)
    /// · thủy thủ đứng/làm việc trên boong mỗi tàu.
    /// Tự chạy (không sửa file khác): chờ TheGioi dựng xong đảo, theo dõi ShipNet.TatCa để thêm thủy thủ.
    /// Đặt tất định theo chỉ số đảo (mọi máy giống nhau), không collider, tắt ở máy chủ batchmode.
    /// Điện thoại: mật độ × 0,382, thủy thủ 1/tàu, cắt hiển thị xa 262 m (PC 424 m).</summary>
    public class TrangTriNgoai : MonoBehaviour
    {
        public const int LopTrangTri = 11;   // lớp riêng để camera cắt theo khoảng cách
        static readonly float Phi = 1.61803f;

        BangTaiNguyen bang;
        bool daoXong;
        readonly HashSet<ShipNet> coThuyThu = new();
        float nhip;

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void Tao()
        {
            if (Application.isBatchMode) return;
            var b = BangTaiNguyen.Lay();
            Debug.Log(b == null ? "[PH] trang trí Asset Store: không có danh mục → bỏ qua"
                                : $"[PH] trang trí Asset Store: danh mục {b.doBo.Length} đồ bờ · {b.diemNhan.Length} điểm nhấn · {b.thuyThu.Length} thủy thủ");
            if (b == null) return;                                  // máy không có gói Asset Store → không làm gì
            var g = new GameObject("TrangTriNgoai");
            DontDestroyOnLoad(g);
            g.AddComponent<TrangTriNgoai>().bang = b;
        }

        void Update()
        {
            if (!daoXong && TheGioi.I != null && TheGioi.I.daos.Count > 0) { daoXong = true; TrangTriDao(TheGioi.I); }
            if ((nhip -= Time.deltaTime) > 0) return;
            nhip = 0.5f;
            CatXa();
            if (bang.thuyThu == null || bang.thuyThu.Length == 0) return;
            foreach (var s in ShipNet.TatCa)
                if (s != null && s.model != null && s.S != null && coThuyThu.Add(s)) DatThuyThu(s);
            coThuyThu.RemoveWhere(s => s == null);
        }

        // ───────────────────────── camera: cắt hiển thị đồ trang trí ở xa
        Camera camDaDat;
        void CatXa()
        {
            var c = Camera.main;
            if (c == null || c == camDaDat) return;
            camDaDat = c;
            var d = c.layerCullDistances;
            d[LopTrangTri] = Game.LaDienThoai ? 262 : 424;
            c.layerCullDistances = d;
            c.layerCullSpherical = true;
        }

        // ───────────────────────── tiện ích
        static float KichThuoc(GameObject g)
        {
            var rs = g.GetComponentsInChildren<Renderer>();
            if (rs.Length == 0) return 1;
            var b = rs[0].bounds;
            foreach (var r in rs) b.Encapsulate(r.bounds);
            return Mathf.Max(b.size.x, b.size.y, b.size.z);
        }

        /// <summary>Tạo bản sao chỉ để nhìn: bỏ collider/rigidbody/script lạ, gán lớp trang trí, co theo kích thước mục tiêu (m).</summary>
        static GameObject Dat(GameObject pf, Transform cha, Vector3 p, Quaternion q, float muc, bool giuAnimator = false)
        {
            var g = Instantiate(pf, p, q, cha);
            foreach (var c in g.GetComponentsInChildren<Collider>(true)) Destroy(c);
            foreach (var rb in g.GetComponentsInChildren<Rigidbody>(true)) Destroy(rb);
            foreach (var mb in g.GetComponentsInChildren<MonoBehaviour>(true)) Destroy(mb);
            if (!giuAnimator) foreach (var a in g.GetComponentsInChildren<Animator>(true)) Destroy(a);
            foreach (var t in g.GetComponentsInChildren<Transform>(true)) t.gameObject.layer = LopTrangTri;
            float k = KichThuoc(g);
            if (k > 0.01f) g.transform.localScale *= muc / k;
            return g;
        }

        /// <summary>Chiều cao (m) theo lưới gốc, không theo khung SkinnedMeshRenderer lúc vừa tạo (hay phình sai).</summary>
        static float ChieuCao(GameObject g)
        {
            float lo = float.MaxValue, hi = float.MinValue;
            foreach (var smr in g.GetComponentsInChildren<SkinnedMeshRenderer>())
            {
                if (smr.sharedMesh == null) continue;
                var b = smr.sharedMesh.bounds;
                foreach (var y in new[] { b.min.y, b.max.y })
                {
                    float w = smr.transform.TransformPoint(new Vector3(b.center.x, y, b.center.z)).y;
                    lo = Mathf.Min(lo, w); hi = Mathf.Max(hi, w);
                }
            }
            foreach (var mf in g.GetComponentsInChildren<MeshFilter>())
            {
                if (mf.sharedMesh == null) continue;
                var b = mf.sharedMesh.bounds;
                foreach (var y in new[] { b.min.y, b.max.y })
                {
                    float w = mf.transform.TransformPoint(new Vector3(b.center.x, y, b.center.z)).y;
                    lo = Mathf.Min(lo, w); hi = Mathf.Max(hi, w);
                }
            }
            return hi > lo ? hi - lo : 0;
        }

        static float MucDo(string ten)
        {
            ten = ten.ToLowerInvariant();
            if (ten.Contains("coconut")) return 1.0f;
            if (ten.Contains("bucket") || ten.Contains("jug")) return 1.618f;
            if (ten.Contains("cannon") || ten.Contains("anchor")) return 4.236f;
            if (ten.Contains("tower") || ten.Contains("watchtower")) return 16.18f;
            if (ten.Contains("shipwreck")) return 26f;
            if (ten.Contains("pier")) return 16.18f;
            if (ten.Contains("rowboat")) return 6.854f;
            if (ten.Contains("flag")) return 6.854f;
            if (ten.Contains("palm")) return 10f;
            return 2.618f;                                          // thùng, rương, lửa trại… (to hơn thật ×φ cho dễ thấy)
        }

        // ───────────────────────── đảo
        void TrangTriDao(TheGioi tg)
        {
            var goc = new GameObject("TrangTriNgoai_Dao").transform;
            float md = Game.LaDienThoai ? 0.382f : 1f;
            int lopDao = TheGioi.LopDao;
            bool coXacTau = false;
            int dem = 0;
            for (int i = 0; i < tg.daos.Count; i++)
            {
                var (tam, r) = tg.daos[i];
                var kieu = i < tg.kieuDaos.Count ? tg.kieuDaos[i] : TheGioi.KieuDao.CatDua;
                var rnd = new System.Random(1618 * 68 + i);

                // đồ nhỏ theo cụm 2–3 món ven bờ
                if (bang.doBo.Length > 0 && kieu != TheGioi.KieuDao.DaNhon)
                {
                    int cum = Mathf.RoundToInt(Mathf.Lerp(3, 8, Mathf.InverseLerp(42, 130, r)) * md);
                    for (int c = 0; c < cum; c++)
                    {
                        float a = (float)rnd.NextDouble() * Mathf.PI * 2, rr = r * (0.618f + 0.3f * (float)rnd.NextDouble());
                        var tamCum = tam + new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a)) * rr;
                        int n = 2 + rnd.Next(2);
                        for (int k = 0; k < n; k++)
                        {
                            var p = tamCum + new Vector3((float)rnd.NextDouble() - 0.5f, 0, (float)rnd.NextDouble() - 0.5f) * 6.854f;
                            var pf = bang.doBo[rnd.Next(bang.doBo.Length)];
                            float yaw = (float)rnd.NextDouble() * 360, bien = 0.85f + 0.3f * (float)rnd.NextDouble();
                            if (pf == null || !Dat(p, lopDao, out var h)) continue;
                            Dat(pf, goc, h, Quaternion.Euler(0, yaw, 0), MucDo(pf.name) * bien);
                            dem++;
                        }
                    }
                }

                // điểm nhấn: 1 món theo kiểu đảo
                if (bang.diemNhan.Length == 0) continue;
                GameObject chon = null;
                if (kieu == TheGioi.KieuDao.CatDua && !coXacTau) { chon = Tim("shipwreck"); coXacTau = chon != null; }
                if (chon == null && kieu == TheGioi.KieuDao.CatDua) chon = Tim(rnd.Next(2) == 0 ? "rowboat" : "pier");
                if (chon == null && kieu == TheGioi.KieuDao.VachDa) chon = Tim("tower");
                if (chon == null && kieu == TheGioi.KieuDao.SanHoVong) chon = Tim("flag");
                if (chon == null || (Game.LaDienThoai && rnd.NextDouble() > 0.618)) continue;
                for (int thu = 0; thu < 8; thu++)
                {
                    float a = (float)rnd.NextDouble() * Mathf.PI * 2;
                    var huong = new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a));
                    var p = tam + huong * r * (chon.name.ToLowerInvariant().Contains("tower") ? 0.382f : 0.854f);
                    if (!Dat(p, lopDao, out var h)) continue;
                    Dat(chon, goc, h, Quaternion.LookRotation(huong), MucDo(chon.name));   // quay ra biển
                    dem++;
                    break;
                }
            }
            Debug.Log($"[PH] trang trí Asset Store: {dem} món trên {tg.daos.Count} đảo");
        }

        GameObject Tim(string tuKhoa)
        {
            foreach (var g in bang.diemNhan) if (g != null && g.name.ToLowerInvariant().Contains(tuKhoa)) return g;
            return null;
        }

        /// <summary>Thả tia từ trên xuống mặt đảo: chỉ nhận chỗ khá phẳng và trên mặt nước.</summary>
        static bool Dat(Vector3 p, int lop, out Vector3 h)
        {
            h = default;
            if (!Physics.Raycast(new Vector3(p.x, 420, p.z), Vector3.down, out var hit, 840, lop)) return false;
            if (hit.normal.y < 0.82f || hit.point.y < 0.42f) return false;
            h = hit.point;
            return true;
        }

        /// <summary>Khung boong trong hệ tọa độ của model: gộp khung các submesh mang vật liệu "Deck" (tau.py: Mat_Deck).
        /// Không tìm thấy → ước lượng theo thông số tàu (fb, B, L).</summary>
        static Bounds TimBoong(Transform model, ShipNet s)
        {
            bool co = false; var kq = new Bounds();
            foreach (var mf in model.GetComponentsInChildren<MeshFilter>())
            {
                var mr = mf.GetComponent<MeshRenderer>(); var m = mf.sharedMesh;
                if (mr == null || m == null) continue;
                var mats = mr.sharedMaterials;
                for (int i = 0; i < mats.Length && i < m.subMeshCount; i++)
                {
                    if (mats[i] == null || !mats[i].name.Contains("Deck")) continue;
                    var b = m.GetSubMesh(i).bounds;
                    for (int g = 0; g < 8; g++)
                    {
                        var goc = new Vector3((g & 1) == 0 ? b.min.x : b.max.x, (g & 2) == 0 ? b.min.y : b.max.y, (g & 4) == 0 ? b.min.z : b.max.z);
                        var p = model.InverseTransformPoint(mf.transform.TransformPoint(goc));
                        if (!co) { kq = new Bounds(p, Vector3.zero); co = true; } else kq.Encapsulate(p);
                    }
                }
            }
            if (!co) kq = new Bounds(new Vector3(0, s.S.fb, 0), new Vector3(s.S.B * 0.618f, 0, s.S.L * 0.618f));
            return kq;
        }

        // ───────────────────────── thủy thủ trên boong
        void DatThuyThu(ShipNet s)
        {
            int n = Game.LaDienThoai ? 1 : 2 + Mathf.Clamp(s.lop.Value, 0, 2);   // Cá Heo 2 · Cá Voi 3 · Rùa Biển 4
            var rnd = new System.Random(unchecked((int)s.NetworkObjectId * 1618 + 42));
            var cha = s.model;
            var boong = TimBoong(cha, s);
            if (s.LaCuaToi) Debug.Log($"[PH] thủy thủ: {n} người trên {s.S.ten}, boong y={boong.min.y:F2}…{boong.max.y:F2} (fb {s.S.fb:F2}), dài {boong.size.z:F1} m");
            for (int i = 0; i < n; i++)
            {
                var pf = bang.thuyThu[rnd.Next(bang.thuyThu.Length)];
                if (pf == null) continue;
                // giữa boong, tránh mũi và đuôi; hai mạn so le
                float z = boong.center.z + Mathf.Lerp(-0.236f, 0.236f, n == 1 ? 0.5f : i / (float)(n - 1)) * boong.size.z;
                float x = boong.center.x + (i % 2 == 0 ? -1 : 1) * boong.size.x * 0.236f;
                var p = cha.TransformPoint(new Vector3(x, boong.min.y + 0.062f, z));   // boong chính = mặt thấp nhất của vật liệu Deck
                var q = cha.rotation * Quaternion.Euler(0, (float)rnd.NextDouble() * 360, 0);
                var g = Dat(pf, cha, p, q, 1, true);
                // co theo CHIỀU CAO (rìu/vũ khí làm "chiều lớn nhất" sai): người cao ≈ 0,618 × mạn tàu + 1,618 m, đủ nhô khỏi lan can
                float cao = ChieuCao(g);
                float muc = s.S.fb * 0.618f + 1.618f;
                if (cao > 0.01f) g.transform.localScale *= muc / cao;
                if (s.LaCuaToi && i == 0) Debug.Log($"[PH] thủy thủ[0] {pf.name}: cao gốc {cao:F2} → {muc:F2} m, vị trí {g.transform.position:F1}");
                var an = g.GetComponentInChildren<Animator>();
                if (an != null)
                {
                    an.cullingMode = AnimatorCullingMode.CullCompletely;
                    int lam = Animator.StringToHash("Lumbering"), dung = Animator.StringToHash("Idle");
                    int st = rnd.NextDouble() < 0.382 && an.HasState(0, lam) ? lam : dung;
                    if (an.HasState(0, st)) an.Play(st, 0, (float)rnd.NextDouble());
                    an.speed = 0.85f + 0.3f * (float)rnd.NextDouble();
                }
            }
        }
    }
}
