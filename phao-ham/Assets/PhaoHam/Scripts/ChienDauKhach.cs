using System.Collections.Generic;
using UnityEngine;
using UnityEngine.InputSystem;

namespace PhaoHam
{
    /// <summary>Phía máy khách của lối chơi (chỉ vẽ + gửi yêu cầu, không quyết định gì):
    /// · phím F/G kỹ năng, X đổi chế độ bắn (cả mạn / so le), 3 nạp đạn xích
    /// · vạch quỹ đạo dự đoán + vòng tản ở điểm rơi (co/nở theo độ ổn định ngắm)
    /// · màn khói, ẩn tàu địch trong khói, vòng 3 vùng chiếm (chế độ 1).
    /// Nút cảm ứng: giao diện gọi ShipNet.CuaToi.YeuCau(HanhDong.…) — xem API trong ShipNet.ChienDau.cs.</summary>
    public class ChienDauKhach : MonoBehaviour
    {
        public static ChienDauKhach I;
        /// <summary>Bật/tắt vạch quỹ đạo (tùy chọn giao diện).</summary>
        public static bool HienVach = true;

        LineRenderer vach, vongTan;
        const int SoDiemVach = 26, SoDiemVong = 42;
        readonly Vector3[] diemVach = new Vector3[SoDiemVach], diemVong = new Vector3[SoDiemVong];
        readonly Dictionary<ShipNet, ParticleSystem> khoi = new();
        readonly Dictionary<ShipNet, (Renderer[] r, bool an)> hinhTau = new();
        readonly List<ShipNet> xoa = new();
        LineRenderer[] vongVung;
        GameObject vongGiua;
        float nhipAn;

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void Tao()
        {
            if (Application.isBatchMode || I != null) return;
            var g = new GameObject("ChienDauKhach");
            DontDestroyOnLoad(g);
            I = g.AddComponent<ChienDauKhach>();
        }

        static LineRenderer Duong(string ten, int n, bool vong)
        {
            var g = new GameObject(ten);
            DontDestroyOnLoad(g);
            var l = g.AddComponent<LineRenderer>();
            l.positionCount = n; l.loop = vong; l.useWorldSpace = true;
            l.sharedMaterial = HieuUng.VatLieu("Vet");
            l.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            l.receiveShadows = false;
            l.alignment = LineAlignment.View;
            l.numCapVertices = 0;
            l.enabled = false;
            return l;
        }

        void Start()
        {
            vach = Duong("VachQuyDao", SoDiemVach, false);
            vongTan = Duong("VongTan", SoDiemVong, true);
        }

        void Update()
        {
            var toi = ShipNet.CuaToi;
            bool song = toi != null && toi.IsSpawned && !toi.chim.Value;
            if (song) DocPhim(toi);
            DangKyHud(song ? toi : null);
            VeVach(song ? toi : null);
            VeKhoi();
            if ((nhipAn -= Time.deltaTime) <= 0) { nhipAn = 0.2f; AnTrongKhoi(toi); }
            VeVung();
        }

        void DocPhim(ShipNet toi)
        {
            var kb = Keyboard.current;
            if (kb == null) return;
            if (kb.fKey.wasPressedThisFrame) toi.YeuCau(HanhDong.KyNang1);
            if (kb.gKey.wasPressedThisFrame) toi.YeuCau(HanhDong.KyNang2);
            if (kb.xKey.wasPressedThisFrame) toi.YeuCau(HanhDong.DoiCheDoBan);
            if (kb.digit3Key.wasPressedThisFrame) toi.YeuCau(HanhDong.NapXich);
        }

        // ───────────────────────── nối vào HUD chung (CongHud → GiaoDien vẽ ô kỹ năng, cảnh báo)
        ShipNet tauHud; CheDoBan cheDoHud; byte hongHud; bool dinhViHud;

        void DangKyHud(ShipNet toi)
        {
            if (toi != tauHud)
            {
                foreach (var id in new[] { "kn1", "kn2", "chedo", "xich" }) CongHud.XoaKyNang(id);
                tauHud = toi; hongHud = 0; dinhViHud = false;
                if (toi == null) return;
                for (int k = 0; k < 2; k++)
                {
                    int kk = k; var kn = toi.KyNangCua(k);
                    CongHud.DangKyKyNang(new CongHud.KyNang
                    {
                        id = k == 0 ? "kn1" : "kn2", ten = kn.ten, phim = k == 0 ? "F" : "G",
                        hoiChieu = () => tauHud != null ? tauHud.TiLeHoi(kk) : 1,
                        dangDung = () => tauHud != null && tauHud.DangHieuLuc(kk),
                        bam = () => tauHud?.YeuCau(kk == 0 ? HanhDong.KyNang1 : HanhDong.KyNang2),
                        mau = k == 0 ? new Color(0.3f, 0.62f, 0.95f) : new Color(0.38f, 0.8f, 0.55f)
                    });
                }
                DangKyCheDo(toi);
                CongHud.DangKyKyNang(new CongHud.KyNang
                {
                    id = "xich", ten = "Đạn xích", phim = "3",
                    hoiChieu = () => tauHud == null ? 1 : tauHud.napXich.Value ? 0.618f : tauHud.soXich.Value == 0 ? 1 : 0,
                    dangDung = () => tauHud != null && tauHud.napXich.Value,
                    bam = () => tauHud?.YeuCau(HanhDong.NapXich),
                    mau = new Color(0.95f, 0.62f, 0.3f)
                });
            }
            if (toi == null) return;
            if (toi.CheDoBanHienTai != cheDoHud) DangKyCheDo(toi);

            // bộ phận vừa hỏng / bị định vị → cảnh báo đỏ trên HUD
            byte h = toi.hong.Value, moi = (byte)(h & ~hongHud);
            if ((moi & (byte)BoPhan.BanhLai) != 0) CongHud.BaoSinhVat("KẸT BÁNH LÁI!", 2.6f, 3);
            if ((moi & (byte)BoPhan.May) != 0) CongHud.BaoSinhVat("HỎNG BUỒM — tàu chậm lại", 2.6f, 3);
            if ((moi & (byte)BoPhan.Thung) != 0) CongHud.BaoSinhVat("THỦNG NƯỚC — bấm sửa chữa!", 2.6f, 3);
            if ((moi & (byte)BoPhan.KhoDan) != 0) CongHud.BaoSinhVat("KHO ĐẠN NỔ!", 2.6f, 3);
            hongHud = h;
            if (toi.DangBiDinhVi && !dinhViHud) CongHud.BaoSinhVat("Tàu bạn BỊ ĐỊNH VỊ", 2.6f, 2);
            dinhViHud = toi.DangBiDinhVi;
        }

        void DangKyCheDo(ShipNet toi)
        {
            cheDoHud = toi.CheDoBanHienTai;
            CongHud.DangKyKyNang(new CongHud.KyNang
            {
                id = "chedo", ten = cheDoHud == CheDoBan.CaMan ? "Cả mạn" : "So le", phim = "X",
                hoiChieu = () => 0, dangDung = () => tauHud != null && tauHud.CheDoBanHienTai == CheDoBan.SoLe,
                bam = () => tauHud?.YeuCau(HanhDong.DoiCheDoBan),
                mau = new Color(0.62f, 0.5f, 0.9f)
            });
        }

        /// <summary>Dòng chữ thử tối thiểu (kỹ năng, chế độ bắn, xích, tản, bộ phận hỏng).
        /// Giao diện chính (GiaoDien) vẽ HUD đẹp thì đặt HienChuThu = false.</summary>
        public static bool HienChuThu = false;   // HUD chính vẽ qua CongHud (DangKyHud)
        GUIStyle kieuChu;
        readonly System.Text.StringBuilder sb = new();

        void OnGUI()
        {
            var toi = ShipNet.CuaToi;
            if (!HienChuThu || toi == null || !toi.IsSpawned || toi.chim.Value) return;
            kieuChu ??= new GUIStyle(GUI.skin.label) { fontSize = Mathf.RoundToInt(Screen.height / 42f), alignment = TextAnchor.LowerCenter, richText = true };
            sb.Clear();
            for (int k = 0; k < 2; k++)
            {
                var kn = toi.KyNangCua(k);
                sb.Append(k == 0 ? "[F] " : "   [G] ").Append(kn.ten).Append(' ');
                if (toi.DangHieuLuc(k)) sb.Append("<color=#7CFF9A>đang dùng ").Append(toi.HieuLucConLai(k).ToString("F0")).Append("s</color>");
                else if (toi.HoiConLai(k) > 0) sb.Append("<color=#FFB070>").Append(toi.HoiConLai(k).ToString("F0")).Append("s</color>");
                else sb.Append("<color=#7CFF9A>sẵn sàng</color>");
            }
            sb.Append("   [X] ").Append(toi.CheDoBanHienTai == CheDoBan.CaMan ? "Cả mạn" : "So le");
            sb.Append("   [3] Xích ").Append(toi.soXich.Value).Append(toi.napXich.Value ? " (đang nạp)" : "");
            sb.Append("   Tản ×").Append(toi.doTan.Value.ToString("F2"));
            if (toi.Hong(BoPhan.BanhLai)) sb.Append("   <color=#FF7060>KẸT LÁI</color>");
            if (toi.Hong(BoPhan.May)) sb.Append("   <color=#FF7060>HỎNG BUỒM/MÁY</color>");
            if (toi.Hong(BoPhan.Thung)) sb.Append("   <color=#FF7060>THỦNG NƯỚC</color>");
            if (toi.DangBiDinhVi) sb.Append("   <color=#FFD040>BỊ ĐỊNH VỊ</color>");
            float h = Screen.height;
            GUI.Label(new Rect(0, h * 0.70f, Screen.width, h * 0.07f), sb.ToString(), kieuChu);
        }

        // ───────────────────────── vạch quỹ đạo + vòng tản
        void VeVach(ShipNet toi)
        {
            var dk = DieuKhien.I;
            if (toi == null || dk == null || !HienVach || TranDau.I == null || TranDau.I.trangThai.Value == 2)
            { vach.enabled = false; vongTan.enabled = false; return; }

            Transform mieng = null; bool san = false;
            foreach (var th in toi.thaps)
                if (th.trongCung) { if (mieng == null) mieng = th.mieng; if (th.nap <= 0) { san = true; mieng = th.mieng; break; } }
            Vector3 tu = mieng != null ? mieng.position : toi.transform.position + Vector3.up * toi.S.fb;
            Vector3 dich = toi.KepTam(tu, dk.diemNgam);
            bool ngoaiTam = dk.khoangCachNgam > toi.S.tamBan;

            DanDao.Goc(tu, dich, toi.S.vDan, out float goc);
            Vector3 h = dich - tu; h.y = 0;
            float d = Mathf.Max(h.magnitude, 0.01f); h /= d;
            float vx = toi.S.vDan * Mathf.Cos(goc * Mathf.Deg2Rad), vy = toi.S.vDan * Mathf.Sin(goc * Mathf.Deg2Rad);
            float T = d / Mathf.Max(vx, 1);
            for (int i = 0; i < SoDiemVach; i++)
            {
                float t = T * i / (SoDiemVach - 1);
                diemVach[i] = tu + h * vx * t + Vector3.up * (vy * t - 0.5f * BangTau.G * t * t);
            }
            Color c = mieng == null ? new Color(1, 0.35f, 0.3f, 0.35f)          // không khẩu nào quay tới: phải quay mạn
                    : ngoaiTam ? new Color(1, 0.62f, 0.3f, 0.5f)                // ngoài tầm: rơi ở mép tầm
                    : san ? new Color(0.62f, 1, 0.72f, 0.62f)                   // sẵn sàng
                    : new Color(1, 1, 1, 0.38f);                                // đang nạp
            if (dk.ongNhom) c.a = Mathf.Min(1, c.a * 1.382f);
            vach.enabled = true;
            vach.SetPositions(diemVach);
            vach.startWidth = 0.26f; vach.endWidth = Mathf.Max(0.62f, d * 0.0042f);
            vach.startColor = new Color(c.r, c.g, c.b, c.a * 0.382f); vach.endColor = c;

            // vòng tản: elip ngang r, dọc r·φ (đạn tản dọc dài hơn ngang)
            float r = toi.BanKinhTan(tu, dich);
            Vector3 tam = new Vector3(dich.x, 0.62f, dich.z), ngang = Vector3.Cross(Vector3.up, h);
            for (int i = 0; i < SoDiemVong; i++)
            {
                float a = i * Mathf.PI * 2 / SoDiemVong;
                diemVong[i] = tam + ngang * (Mathf.Cos(a) * r) + h * (Mathf.Sin(a) * r * Phi.V);
            }
            vongTan.enabled = true;
            vongTan.SetPositions(diemVong);
            vongTan.widthMultiplier = Mathf.Max(0.62f, r * 0.068f);
            vongTan.startColor = vongTan.endColor = c;
        }

        // ───────────────────────── màn khói
        void VeKhoi()
        {
            foreach (var s in ShipNet.TatCa)
                if (s.DangThaKhoi && !khoi.ContainsKey(s)) khoi[s] = TaoKhoi(s.viTriKhoi.Value);
            xoa.Clear();
            foreach (var kv in khoi)
            {
                if (kv.Key != null && kv.Key.IsSpawned && kv.Key.DangThaKhoi) continue;
                if (kv.Value != null) { kv.Value.Stop(true, ParticleSystemStopBehavior.StopEmitting); Destroy(kv.Value.gameObject, 8); }
                xoa.Add(kv.Key);
            }
            foreach (var k in xoa) khoi.Remove(k);
        }

        static ParticleSystem TaoKhoi(Vector3 p)
        {
            var g = new GameObject("ManKhoi");
            g.transform.SetPositionAndRotation(new Vector3(p.x, 2, p.z), Quaternion.Euler(-90, 0, 0));
            var ps = g.AddComponent<ParticleSystem>();
            ps.Stop(true, ParticleSystemStopBehavior.StopEmittingAndClear);
            bool dt = Game.LaDienThoai;
            var mn = ps.main;
            mn.duration = 1; mn.loop = true;
            mn.startLifetime = new ParticleSystem.MinMaxCurve(6.8f, 11f);
            mn.startSpeed = new ParticleSystem.MinMaxCurve(0.6f, 2.6f);
            mn.startSize = new ParticleSystem.MinMaxCurve(42, 68);
            mn.startColor = new Color(0.93f, 0.93f, 0.96f, 0.62f);
            mn.simulationSpace = ParticleSystemSimulationSpace.World;
            mn.maxParticles = dt ? 26 : 68;
            mn.startRotation = new ParticleSystem.MinMaxCurve(0, Mathf.PI * 2);
            var em = ps.emission; em.rateOverTime = dt ? 2.6f : 6.8f;
            var sh = ps.shape; sh.shapeType = ParticleSystemShapeType.Circle; sh.radius = LuatChoi.BanKinhKhoi * 0.786f;
            var col = ps.colorOverLifetime; col.enabled = true;
            var gr = new Gradient();
            gr.SetKeys(new[] { new GradientColorKey(Color.white, 0), new GradientColorKey(Color.white, 1) },
                       new[] { new GradientAlphaKey(0, 0), new GradientAlphaKey(1, 0.236f), new GradientAlphaKey(1, 0.618f), new GradientAlphaKey(0, 1) });
            col.color = new ParticleSystem.MinMaxGradient(gr);
            var r = g.GetComponent<ParticleSystemRenderer>();
            r.sharedMaterial = HieuUng.VatLieu("HatMo");
            r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            ps.Play();
            return ps;
        }

        /// <summary>Tàu địch trong khói (và không bị định vị) thì không vẽ, trừ khi đã ở gần.</summary>
        void AnTrongKhoi(ShipNet toi)
        {
            Vector3 tu = toi != null ? toi.transform.position : Vector3.zero;
            foreach (var s in ShipNet.TatCa)
            {
                if (s.model == null) continue;
                bool an = toi != null && s != toi && s.doi.Value != toi.doi.Value && s.BiKhoiChe(tu);
                if (!hinhTau.TryGetValue(s, out var hr)) hr = (s.model.GetComponentsInChildren<Renderer>(), false);
                if (hr.an != an) { foreach (var r in hr.r) if (r != null) r.enabled = !an; hr.an = an; }
                hinhTau[s] = hr;
            }
            xoa.Clear();
            foreach (var k in hinhTau.Keys) if (k == null) xoa.Add(k);
            foreach (var k in xoa) hinhTau.Remove(k);
        }

        // ───────────────────────── vòng 3 vùng (chế độ Chiếm 3 vùng)
        void VeVung()
        {
            var td = TranDau.I;
            bool baVung = td != null && td.IsSpawned && td.cheDo.Value == 1;
            if (vongGiua == null) vongGiua = GameObject.Find("VongChiem");
            if (vongGiua != null && vongGiua.activeSelf == baVung) vongGiua.SetActive(!baVung);
            if (!baVung) { if (vongVung != null) foreach (var l in vongVung) l.enabled = false; return; }
            if (vongVung == null)
            {
                vongVung = new LineRenderer[3];
                for (int i = 0; i < 3; i++)
                {
                    var l = vongVung[i] = Duong("Vung" + "ABC"[i], 68, true);
                    l.sharedMaterial = HieuUng.VatLieu("Vong");
                    l.alignment = LineAlignment.View;
                    l.widthMultiplier = 5.2f;
                    var c = TranDau.ViTriVung(i);
                    for (int k = 0; k < 68; k++)
                    {
                        float a = k * Mathf.PI * 2 / 68;
                        l.SetPosition(k, c + new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a)) * TranDau.BanKinhVung + Vector3.up * 1.6f);
                    }
                }
            }
            for (int i = 0; i < 3; i++)
            {
                float v = td.GiaTriVung(i) / 100f;
                Color c = v >= 0 ? Color.Lerp(Color.white, ShipNet.MauDoi[0], v) : Color.Lerp(Color.white, ShipNet.MauDoi[1], -v);
                vongVung[i].enabled = true;
                vongVung[i].startColor = vongVung[i].endColor = c;
            }
        }
    }
}
