using System.Collections.Generic;
using Unity.Collections;
using Unity.Netcode;
using UnityEngine;

namespace PhaoHam
{
    /// <summary>Luật trận (chạy trên máy chủ). Hai chế độ:
    /// 0 · Hạm đội — không hồi sinh; thắng khi hạ hết địch, chiếm vòng giữa đủ 100, hoặc còn nhiều % máu hơn lúc hết giờ.
    /// 1 · Chiếm 3 vùng — mỗi tàu hồi sinh MỘT lần; vùng đang giữ +1,618 điểm/s, hạ tàu +110; đủ 1000 điểm thắng.
    /// Kinh nghiệm theo đóng góp: sát thương, hạ tàu, hỗ trợ, chiếm vùng, phát hiện (định vị); phạt bắn đồng đội; người bỏ trận được bot lái thay.</summary>
    public class TranDau : NetworkBehaviour
    {
        public static TranDau I;
        public const float BanKinhChiem = 260, BanKinhVung = 162, NghiSauTran = 16;
        public static float ThoiGianTran = 618;
        /// <summary>Chế độ cho trận kế tiếp (menu hoặc tham số -chedo 0|1).</summary>
        public static byte CheDoMacDinh;
        public static readonly string[] TenCheDo = { "Hạm đội", "Chiếm 3 vùng" };

        public NetworkVariable<byte> trangThai = new(0);      // 0 đếm ngược · 1 đang đánh · 2 kết thúc
        public NetworkVariable<float> dongHo = new(0);
        public NetworkVariable<float> chiem = new(0);          // chế độ 0: +100 đội Xanh, −100 đội Đỏ
        public NetworkVariable<sbyte> doiThang = new(-1);
        public NetworkVariable<byte> cheDo = new(0);
        public NetworkVariable<float> vung0 = new(0), vung1 = new(0), vung2 = new(0);   // chế độ 1: −100 … +100 mỗi vùng
        public NetworkVariable<float> diemXanh = new(0), diemDo = new(0);              // chế độ 1: điểm đội

        /// <summary>Máy khách: chi tiết thưởng cuối trận (để giao diện vẽ bảng đóng góp).</summary>
        public static event System.Action<string> KhiCoChiTietThuong;

        class ThongKe
        {
            public float satThuong, chiem, phatHien, dongDoi; public int ha, hoTro, haDongDoi;
            public int chim;
            public ulong chu; public bool nguoi, boTran, daNhacDongDoi; public string ten;
        }
        readonly Dictionary<ulong, ThongTinNguoiChoi> nguoi = new();
        readonly Dictionary<ulong, byte> doiCua = new();
        readonly Dictionary<ShipNet, ThongKe> tk = new();
        readonly Dictionary<ShipNet, HashSet<ShipNet>> daBanVao = new();      // ai đã gây sát thương lên tàu này (tính hỗ trợ)
        readonly List<(ShipNet s, float luc)> choHoiSinh = new();
        static readonly Dictionary<string, int> boTranTruoc = new();          // tên → số lần bỏ trận (phạt trận kế)
        int[] soTauDoi = new int[2];
        float gioTran, thoatLuc = -1;
        int demTruoc = -1, chuVungTruoc0 = -1, chuVungTruoc1 = -1, chuVungTruoc2 = -1;
        static readonly string[] TenVung = { "A", "B", "C" };

        public override void OnNetworkSpawn()
        {
            I = this;
            if (!IsServer) return;
            TuThu.DocThamSo();
            var a = System.Environment.GetCommandLineArgs();
            for (int i = 0; i + 1 < a.Length; i++)
                if (a[i] == "-chedo" && byte.TryParse(a[i + 1], out byte cd)) CheDoMacDinh = (byte)Mathf.Clamp(cd, 0, 1);
            NetworkManager.OnClientConnectedCallback += Vao;
            NetworkManager.OnClientDisconnectCallback += Roi;
            foreach (var id in NetworkManager.ConnectedClientsIds) Vao(id);
            BatDauVong();
        }

        public override void OnNetworkDespawn()
        {
            if (IsServer && NetworkManager != null)
            {
                NetworkManager.OnClientConnectedCallback -= Vao;
                NetworkManager.OnClientDisconnectCallback -= Roi;
            }
            if (I == this) I = null;
        }

        // ───────────────────────── vùng chiếm (chế độ 1) — vị trí tính từ đảo nên mọi máy ra cùng kết quả
        static Vector3[] vungCache;
        public static Vector3 ViTriVung(int i)
        {
            if (vungCache == null)
            {
                vungCache = new Vector3[3];
                Vector3 tot = new Vector3(786, 0, 0);
                if (TheGioi.I != null)
                {
                    float[] xs = { 786, 700, 860, 620, 940 }, zs = { 0, 110, -110, 220, -220 };
                    bool xong = false;
                    foreach (var x in xs)
                    {
                        foreach (var z in zs)
                        {
                            var p = new Vector3(x, 0, z);
                            bool trong = true;
                            foreach (var d in TheGioi.I.daos)
                                if ((d.tam - p).magnitude < d.r + BanKinhVung + 26 || (d.tam + p).magnitude < d.r + BanKinhVung + 26) { trong = false; break; }
                            if (trong) { tot = p; xong = true; break; }
                        }
                        if (xong) break;
                    }
                }
                vungCache[0] = -tot; vungCache[1] = Vector3.zero; vungCache[2] = tot;   // đối xứng qua tâm: công bằng hai đội
            }
            return vungCache[Mathf.Clamp(i, 0, 2)];
        }

        public float GiaTriVung(int i) => i == 0 ? vung0.Value : i == 1 ? vung1.Value : vung2.Value;
        /// <summary>Vùng i thuộc đội nào: 0 Xanh, 1 Đỏ, −1 chưa ai giữ.</summary>
        public int ChuVung(int i) { float v = GiaTriVung(i); return v >= 100 ? 0 : v <= -100 ? 1 : -1; }
        NetworkVariable<float> BienVung(int i) => i == 0 ? vung0 : i == 1 ? vung1 : vung2;

        // ───────────────────────── người vào / ra
        void Vao(ulong id)
        {
            if (nguoi.ContainsKey(id)) return;
            if (!Mang.ThongTin.TryGetValue(id, out var t)) t = new ThongTinNguoiChoi { ten = "Thuyền trưởng " + id };
            nguoi[id] = t;
            int x = 0, d = 0;
            foreach (var v in doiCua.Values) if (v == 0) x++; else d++;
            doiCua[id] = (byte)(x <= d ? 0 : 1);
            Debug.Log($"[PH] {t.ten} vào đội {(doiCua[id] == 0 ? "Xanh" : "Đỏ")}");
            if (trangThai.Value == 0) TaoTau(t, doiCua[id], id, false);
            else ThongBaoRpc(new FixedString128Bytes("Trận đang diễn ra — bạn sẽ vào trận kế tiếp."), RpcTarget.Single(id, RpcTargetUse.Temp));
        }

        void Roi(ulong id)
        {
            nguoi.Remove(id); doiCua.Remove(id);
            foreach (var s in ShipNet.TatCa.ToArray())
            {
                if (s.laBotNV.Value || s.OwnerClientId != id && !(tk.TryGetValue(s, out var t0) && t0.chu == id && t0.nguoi)) continue;
                if (!s.IsSpawned) continue;
                if (trangThai.Value == 1 && tk.TryGetValue(s, out var t))
                {
                    // bỏ trận giữa chừng: bot lái thay, người bỏ không nhận thưởng và bị phạt trận sau
                    s.ChuyenThanhBot();
                    t.boTran = true; t.nguoi = false;
                    boTranTruoc[t.ten] = (boTranTruoc.TryGetValue(t.ten, out int n) ? n : 0) + 1;
                    Debug.Log($"[PH] {t.ten} bỏ trận — bot lái thay");
                    SuKienRpc((byte)CongTran.SuKien.BoTran, new FixedString128Bytes(CatChuoi($"{t.ten} rời trận — bot lái thay", 120)), 1, RpcTarget.ClientsAndHost);
                }
                else s.NetworkObject.Despawn(true);
            }
        }

        void BatDauVong()
        {
            foreach (var s in ShipNet.TatCa.ToArray()) if (s.IsSpawned) s.NetworkObject.Despawn(true);
            QuanLyDan.I?.XoaHet();
            tk.Clear(); daBanVao.Clear(); choHoiSinh.Clear(); soTauDoi = new int[2];
            demTruoc = -1; chuVungTruoc0 = chuVungTruoc1 = chuVungTruoc2 = -1;
            cheDo.Value = CheDoMacDinh;
            trangThai.Value = 0; dongHo.Value = Mang.DemNguoc; chiem.Value = 0; doiThang.Value = -1;
            vung0.Value = 0; vung1.Value = 0; vung2.Value = 0; diemXanh.Value = 0; diemDo.Value = 0;
            foreach (var kv in nguoi) TaoTau(kv.Value, doiCua[kv.Key], kv.Key, false);
            Debug.Log($"[PH] VÒNG MỚI — {TenCheDo[cheDo.Value]} — đếm ngược");
            SuKienRpc((byte)CongTran.SuKien.DemNguoc, new FixedString128Bytes(CatChuoi(CongTran.MoTaCheDo(cheDo.Value), 120)), 1, RpcTarget.ClientsAndHost);
        }

        static readonly string[] TenBot = { "Hải Âu", "Bạch Đằng", "Sóng Thần", "Rạn San Hô", "Mũi Né", "Côn Lôn", "Hòn Khoai", "Vân Đồn", "Cửa Việt", "Ghềnh Ráng" };

        static Vector3 ViTriXuatPhat(byte doi, int i) =>
            new Vector3((i % 2 == 0 ? 1 : -1) * ((i + 1) / 2) * 110f, 0, doi == 0 ? -1000 : 1000);

        void TaoTau(ThongTinNguoiChoi t, byte doi, ulong chu, bool bot)
        {
            int i = soTauDoi[doi]++;
            var go = Instantiate(Mang.I.prefabTau, ViTriXuatPhat(doi, i), Quaternion.Euler(0, doi == 0 ? 0 : 180, 0));
            var s = go.GetComponent<ShipNet>();
            s.lop.Value = (byte)t.lop; s.doi.Value = doi; s.goiCap.Value = t.goi;
            s.ten.Value = new FixedString64Bytes(t.ten);
            s.laBotNV.Value = bot; s.tuLai = bot || t.tuLai;
            s.hoiSinhConLai.Value = (byte)(cheDo.Value == 1 ? 1 : 0);
            s.NetworkObject.DontDestroyWithOwner = !bot;   // người rớt mạng: tàu ở lại để bot lái thay
            if (bot) s.NetworkObject.Spawn(true); else s.NetworkObject.SpawnWithOwnership(chu, true);
            tk[s] = new ThongKe { chu = chu, nguoi = !bot, ten = t.ten };
        }

        void LapBot()
        {
            int co = Mathf.Max(Mang.SoTauMoiDoi, Mathf.Max(soTauDoi[0], soTauDoi[1]));
            int k = 0;
            for (byte doi = 0; doi < 2; doi++)
                while (soTauDoi[doi] < co)
                {
                    int lop = (k * 7 + doi) % 3; // trộn lớp tàu
                    TaoTau(new ThongTinNguoiChoi { ten = "Bot " + TenBot[k % TenBot.Length], lop = lop, goi = 0 }, doi, NetworkManager.ServerClientId, true);
                    k++;
                }
        }

        void Update()
        {
            if (!IsServer) return;
            if (thoatLuc > 0 && Time.realtimeSinceStartup >= thoatLuc) { thoatLuc = -1; Application.Quit(TuThu.MaThoat); return; }
            float dt = Time.deltaTime;
            dongHo.Value = Mathf.Max(0, dongHo.Value - dt);
            int giay = Mathf.CeilToInt(dongHo.Value);
            switch (trangThai.Value)
            {
                case 0:
                    // đếm ngược rõ ràng: 3 · 2 · 1 · KHAI HỎA!
                    if (giay != demTruoc && giay >= 1 && giay <= 3)
                        SuKienRpc((byte)CongTran.SuKien.DemNguoc, new FixedString128Bytes(giay.ToString()), 2, RpcTarget.ClientsAndHost);
                    demTruoc = giay;
                    if (dongHo.Value <= 0)
                    {
                        LapBot();
                        trangThai.Value = 1; dongHo.Value = ThoiGianTran; gioTran = 0; demTruoc = -1;
                        Debug.Log($"[PH] BẮT ĐẦU TRẬN ({TenCheDo[cheDo.Value]}): {ShipNet.TatCa.Count} tàu");
                        SuKienRpc((byte)CongTran.SuKien.BatDau, new FixedString128Bytes("KHAI HỎA!"), 3, RpcTarget.ClientsAndHost);
                    }
                    break;
                case 1:
                    gioTran += dt;
                    if (giay != demTruoc && (giay == 60 || giay == 30 || giay == 10) && demTruoc > giay)
                        SuKienRpc((byte)CongTran.SuKien.ConGiay, new FixedString128Bytes($"Còn {giay} giây"), (byte)(giay <= 10 ? 3 : 2), RpcTarget.ClientsAndHost);
                    demTruoc = giay;
                    TuThu.KiemTra(dt);
                    Danh(dt);
                    break;
                case 2:
                    if (dongHo.Value <= 0) BatDauVong();
                    break;
            }
        }

        void Danh(float dt)
        {
            int[] song = new int[2];
            float[] mau = new float[2];
            foreach (var s in ShipNet.TatCa)
            {
                if (s.chim.Value) continue;
                song[s.doi.Value]++;
                mau[s.doi.Value] += s.hp.Value / Mathf.Max(1, s.S.hp);
            }
            // hồi sinh (chế độ 1): tàu chìm còn lượt sẽ trở lại ở điểm xuất phát sau 11 giây
            for (int i = choHoiSinh.Count - 1; i >= 0; i--)
            {
                var (s, luc) = choHoiSinh[i];
                if (s == null || !s.IsSpawned) { choHoiSinh.RemoveAt(i); continue; }
                song[s.doi.Value]++;   // còn lượt hồi sinh = chưa bị loại
                if (gioTran < luc) continue;
                choHoiSinh.RemoveAt(i);
                int slot = Random.Range(0, 3);
                s.HoiSinh(ViTriHoiSinh(s.doi.Value, slot), Quaternion.Euler(0, s.doi.Value == 0 ? 0 : 180, 0));
                TuThu.SoHoiSinh++;
                Debug.Log($"[PH] HỒI SINH: {s.ten.Value}");
                if (tk.TryGetValue(s, out var tt) && tt.nguoi)
                    SuKienRpc((byte)CongTran.SuKien.DaHoiSinh, new FixedString128Bytes("Đã hồi sinh — được bảo vệ 2,6 giây"), 1, RpcTarget.Single(tt.chu, RpcTargetUse.Temp));
            }

            if (cheDo.Value == 0) ChiemGiua(dt); else ChiemBaVung(dt);

            if (song[0] == 0 || song[1] == 0) KetThuc((sbyte)(song[0] == 0 ? 1 : 0), "Hạ toàn bộ hạm đội địch");
            else if (cheDo.Value == 0)
            {
                if (chiem.Value >= 100) KetThuc(0, "Chiếm vùng biển giữa");
                else if (chiem.Value <= -100) KetThuc(1, "Chiếm vùng biển giữa");
                else if (dongHo.Value <= 0) KetThuc((sbyte)(mau[0] >= mau[1] ? 0 : 1), "Hết giờ — còn nhiều máu hơn");
            }
            else
            {
                if (diemXanh.Value >= LuatChoi.DiemThangVung) KetThuc(0, "Đủ 1000 điểm chiếm vùng");
                else if (diemDo.Value >= LuatChoi.DiemThangVung) KetThuc(1, "Đủ 1000 điểm chiếm vùng");
                else if (dongHo.Value <= 0)
                {
                    bool hoa = Mathf.Abs(diemXanh.Value - diemDo.Value) < 0.5f;
                    sbyte t = hoa ? (sbyte)(mau[0] >= mau[1] ? 0 : 1) : (sbyte)(diemXanh.Value > diemDo.Value ? 0 : 1);
                    KetThuc(t, hoa ? "Hết giờ — hòa điểm, còn nhiều máu hơn" : "Hết giờ — nhiều điểm hơn");
                }
            }
        }

        /// <summary>Chế độ 0: chỉ một đội trong vòng thì điểm chạy, có cả hai đội thì đứng yên.</summary>
        void ChiemGiua(float dt)
        {
            var trong = new List<ShipNet>[] { new(), new() };
            foreach (var s in ShipNet.TatCa)
            {
                if (s.chim.Value) continue;
                var p = s.transform.position; p.y = 0;
                if (p.magnitude < BanKinhChiem) trong[s.doi.Value].Add(s);
            }
            int x = trong[0].Count, d = trong[1].Count;
            float cu = chiem.Value;
            if (x > 0 && d == 0) chiem.Value = Mathf.Min(100, cu + 1.618f * Mathf.Min(x, 3) * dt);
            else if (d > 0 && x == 0) chiem.Value = Mathf.Max(-100, cu - 1.618f * Mathf.Min(d, 3) * dt);
            GhiChiem(trong[x > 0 ? 0 : 1], Mathf.Abs(chiem.Value - cu));
        }

        /// <summary>Chế độ 1: chiếm 3 vùng. Tốc độ chiếm 100/26 điểm/s cho 1 tàu, mỗi tàu thêm ×(1+0,618).</summary>
        void ChiemBaVung(float dt)
        {
            for (int i = 0; i < 3; i++)
            {
                var c = ViTriVung(i);
                var trong = new List<ShipNet>[] { new(), new() };
                foreach (var s in ShipNet.TatCa)
                {
                    if (s.chim.Value) continue;
                    var p = s.transform.position; p.y = 0;
                    if ((p - c).magnitude < BanKinhVung) trong[s.doi.Value].Add(s);
                }
                int x = trong[0].Count, d = trong[1].Count;
                var bien = BienVung(i);
                float cu = bien.Value;
                float toc(int n) => 100f / 26f * (1 + 0.618f * (Mathf.Min(n, 3) - 1));
                if (x > 0 && d == 0) bien.Value = Mathf.Min(100, cu + toc(x) * dt);
                else if (d > 0 && x == 0) bien.Value = Mathf.Max(-100, cu - toc(d) * dt);
                GhiChiem(trong[x > 0 ? 0 : 1], Mathf.Abs(bien.Value - cu));
                int chu = ChuVung(i);
                int truoc = i == 0 ? chuVungTruoc0 : i == 1 ? chuVungTruoc1 : chuVungTruoc2;
                if (chu != truoc && chu >= 0)
                    SuKienRpc((byte)CongTran.SuKien.VungBiChiem, new FixedString128Bytes($"Đội {(chu == 0 ? "Xanh" : "Đỏ")} chiếm vùng {TenVung[i]}"), 2, RpcTarget.ClientsAndHost);
                if (i == 0) chuVungTruoc0 = chu; else if (i == 1) chuVungTruoc1 = chu; else chuVungTruoc2 = chu;
                if (chu == 0) diemXanh.Value += LuatChoi.DiemMoiVung * dt;
                else if (chu == 1) diemDo.Value += LuatChoi.DiemMoiVung * dt;
            }
        }

        void GhiChiem(List<ShipNet> ds, float tang)
        {
            if (tang <= 0 || ds.Count == 0) return;
            foreach (var s in ds)
                if (tk.TryGetValue(s, out var t)) { t.chiem += tang / ds.Count; CapNhatDiem(s, t); }
        }

        void KetThuc(sbyte thang, string lyDo)
        {
            if (trangThai.Value != 1) return;
            trangThai.Value = 2; dongHo.Value = NghiSauTran; doiThang.Value = thang;
            Debug.Log($"[PH] KẾT THÚC: đội {(thang == 0 ? "Xanh" : "Đỏ")} thắng — {lyDo}");
            // đạn đang bay: bỏ hết (máy chủ + hình ảnh) để không còn ai trúng đạn / chìm sau khi đã chấm điểm
            QuanLyDan.I?.XoaHet();
            DonDanRpc();
            choHoiSinh.Clear();

            // bảng thành tích + MVP (điểm đóng góp cao nhất; hòa thì đội thắng)
            var ds = new List<CongTran.Dong>();
            var xpCua = new List<(ThongKe t, int xp, bool win)>();
            int mvp = -1; float diemMvp = float.MinValue;
            foreach (var kv in tk)
            {
                var s = kv.Key; var t = kv.Value;
                if (s == null) continue;
                bool win = s.doi.Value == thang;
                int xp = LuatChoi.TinhXp(t.satThuong, t.ha, t.hoTro, t.chiem, t.phatHien, t.dongDoi, t.haDongDoi, win);
                float diem = LuatChoi.DiemDongGop(t.satThuong, t.ha, t.hoTro, t.chiem, t.phatHien, t.dongDoi, t.haDongDoi);
                var d = new CongTran.Dong
                {
                    ten = new FixedString64Bytes(CatChuoi(t.ten, 18)), doi = s.doi.Value, lop = s.lop.Value,
                    co = (byte)((t.nguoi || t.boTran ? 0 : 1) | (t.boTran ? 4 : 0) | (s.IsSpawned && !s.chim.Value ? 8 : 0)),
                    satThuong = t.satThuong, chiem = t.chiem, phatHien = t.phatHien, dongDoi = t.dongDoi,
                    ha = (ushort)t.ha, hoTro = (ushort)t.hoTro, chim = (ushort)t.chim,
                    diem = Mathf.RoundToInt(diem), xp = t.nguoi ? xp : 0
                };
                float xet = diem + (win ? 0.5f : 0);
                if (!t.boTran && xet > diemMvp) { diemMvp = xet; mvp = ds.Count; }
                ds.Add(d);
                if (t.nguoi) xpCua.Add((t, xp, win));
            }
            ds.Sort((x, y) => y.diem.CompareTo(x.diem));
            if (mvp >= 0)
            {
                // tìm lại MVP sau khi sắp xếp: điểm cao nhất, ưu tiên đội thắng
                int best = -1; float bd = float.MinValue;
                for (int i = 0; i < ds.Count; i++)
                {
                    if (ds[i].BoTran) continue;
                    float x = ds[i].diem + (ds[i].doi == thang ? 0.5f : 0);
                    if (x > bd) { bd = x; best = i; }
                }
                if (best >= 0) { var m = ds[best]; m.co |= 2; ds[best] = m; }
            }
            var bang = new CongTran.Bang { dong = ds.ToArray() };
            ThanhTichRpc(bang, thang, new FixedString128Bytes(CatChuoi(lyDo, 120)));

            foreach (var (t, xp0, win) in xpCua)
            {
                int xp = xp0;
                string phat = "";
                if (boTranTruoc.TryGetValue(t.ten, out int bt) && bt > 0)
                {
                    xp = Mathf.RoundToInt(xp * 0.618f); boTranTruoc.Remove(t.ten);
                    phat = " · phạt bỏ trận trước ×0,618";
                }
                string ct = $"Sát thương {t.satThuong:N0} · Hạ {t.ha} · Hỗ trợ {t.hoTro} · Chiếm {t.chiem:F0} · Phát hiện {t.phatHien:N0}";
                if (t.dongDoi > 0) ct += $" · Bắn đồng đội −{t.dongDoi:N0}";
                ct += phat;
                Debug.Log($"[PH] thưởng {t.ten}: {ct} → +{xp} XP");
                ThuongRpc(win, lyDo, Mathf.RoundToInt(t.satThuong), t.ha, xp, new FixedString512Bytes(CatChuoi(ct, 160)), RpcTarget.Single(t.chu, RpcTargetUse.Temp));
            }

            if (TuThu.XongTran(cheDo.Value, thang, lyDo, gioTran, bang.dong)) thoatLuc = Time.realtimeSinceStartup + 1.618f;
        }

        /// <summary>Cắt chuỗi cho vừa FixedString (UTF-8 tiếng Việt tới 3 byte/ký tự): giới hạn theo SỐ BYTE.</summary>
        static string CatChuoi(string s, int toiDaByte)
        {
            if (string.IsNullOrEmpty(s)) return "";
            var enc = System.Text.Encoding.UTF8;
            if (enc.GetByteCount(s) <= toiDaByte) return s;
            int n = s.Length;
            while (n > 0 && enc.GetByteCount(s.Substring(0, n)) > toiDaByte - 3) n--;
            if (n > 0 && char.IsHighSurrogate(s[n - 1])) n--;
            return s.Substring(0, n) + "…";
        }

        static Vector3 ViTriHoiSinh(byte doi, int slot)
        {
            // chọn ô xuất phát xa địch nhất trong 3 ô của đội
            Vector3 tot = ViTriXuatPhat(doi, slot); float xa = -1;
            for (int i = 0; i < 3; i++)
            {
                var p = ViTriXuatPhat(doi, i); float gan = float.MaxValue;
                foreach (var o in ShipNet.TatCa)
                    if (o.doi.Value != doi && !o.chim.Value) gan = Mathf.Min(gan, (o.transform.position - p).sqrMagnitude);
                if (gan > xa) { xa = gan; tot = p; }
            }
            return tot;
        }

        void CapNhatDiem(ShipNet s, ThongKe t)
        {
            if (s != null && s.IsSpawned)
                s.diemTran.Value = Mathf.RoundToInt(LuatChoi.DiemDongGop(t.satThuong, t.ha, t.hoTro, t.chiem, t.phatHien, t.dongDoi, t.haDongDoi));
        }

        /// <summary>ai gây dmg lên nanNhan (khác đội). Ghi hỗ trợ + phát hiện cho Cá Voi đã định vị nạn nhân.</summary>
        public void GhiSatThuong(ShipNet ai, ShipNet nanNhan, float dmg)
        {
            if (ai == null) return;
            if (tk.TryGetValue(ai, out var t)) { t.satThuong += dmg; CapNhatDiem(ai, t); }
            if (nanNhan == null) return;
            if (!daBanVao.TryGetValue(nanNhan, out var ds)) daBanVao[nanNhan] = ds = new HashSet<ShipNet>();
            ds.Add(ai);
            var dv = nanNhan.NguoiDinhVi;
            if (nanNhan.DangBiDinhVi && dv != null && dv != ai && dv.doi.Value == ai.doi.Value && tk.TryGetValue(dv, out var td))
            { td.phatHien += dmg; CapNhatDiem(dv, td); }
        }

        /// <summary>Ghi sát thương bắn đồng đội. Trả về true nếu đã quá ngưỡng → phản sát thương lại người bắn.</summary>
        public bool GhiBanDongDoi(ShipNet ai, float dmg)
        {
            if (ai == null || !tk.TryGetValue(ai, out var t)) return false;
            t.dongDoi += dmg; CapNhatDiem(ai, t);
            bool qua = t.dongDoi > ai.S.hp * LuatChoi.PhanBanDongDoi;
            if (!t.daNhacDongDoi && t.nguoi)
            {
                t.daNhacDongDoi = true;
                ThongBaoRpc(new FixedString128Bytes("Đừng bắn đồng đội! Bắn quá nhiều sẽ bị phản sát thương."), RpcTarget.Single(t.chu, RpcTargetUse.Temp));
            }
            return qua;
        }

        public void GhiChim(ShipNet ai, ShipNet nanNhan)
        {
            if (ai != null && tk.TryGetValue(ai, out var t))
            {
                if (ai.doi.Value != nanNhan.doi.Value) t.ha++; else t.haDongDoi++;
                CapNhatDiem(ai, t);
            }
            if (tk.TryGetValue(nanNhan, out var tn)) tn.chim++;
            if (daBanVao.TryGetValue(nanNhan, out var ds))
            {
                foreach (var h in ds)
                    if (h != null && h != ai && h.doi.Value != nanNhan.doi.Value && tk.TryGetValue(h, out var th)) { th.hoTro++; CapNhatDiem(h, th); }
                daBanVao.Remove(nanNhan);
            }
            if (cheDo.Value == 1 && trangThai.Value == 1)
            {
                if (nanNhan.doi.Value == 0) diemDo.Value += LuatChoi.DiemHaTau; else diemXanh.Value += LuatChoi.DiemHaTau;
                if (nanNhan.hoiSinhConLai.Value > 0 && !choHoiSinh.Exists(x => x.s == nanNhan))
                {
                    choHoiSinh.Add((nanNhan, gioTran + LuatChoi.HoiSinhSau));
                    if (tn != null && tn.nguoi)
                        SuKienRpc((byte)CongTran.SuKien.HoiSinhSau, new FixedString128Bytes($"Hồi sinh sau {LuatChoi.HoiSinhSau:F0} giây"), 2, RpcTarget.Single(tn.chu, RpcTargetUse.Temp));
                }
            }
            string a = ai != null ? ai.ten.Value.ToString() : "Hỏa hoạn";
            Debug.Log($"[PH] CHÌM: {nanNhan.ten.Value} bởi {a}");
            TinChimRpc(new FixedString64Bytes(a), nanNhan.ten.Value, ai != null ? ai.doi.Value : (byte)2);
        }

        [Rpc(SendTo.ClientsAndHost)]
        void TinChimRpc(FixedString64Bytes ai, FixedString64Bytes nanNhan, byte doiAi)
        {
            GiaoDien.I?.TinChim(ai.ToString(), nanNhan.ToString(), doiAi);
        }

        [Rpc(SendTo.SpecifiedInParams)]
        void ThuongRpc(bool thang, FixedString128Bytes lyDo, int satThuong, int ha, int xp, FixedString512Bytes chiTiet, RpcParams p = default)
        {
            Game.I.HoSo.CongXp(xp);
            Debug.Log($"[PH] CLIENT nhận thưởng +{xp} XP ({(thang ? "thắng" : "thua")}) — {chiTiet}");
            GiaoDien.I?.KetQua(thang, lyDo.ToString(), satThuong, ha, xp);
            KhiCoChiTietThuong?.Invoke(chiTiet.ToString());
        }

        [Rpc(SendTo.SpecifiedInParams)]
        void SuKienRpc(byte loai, FixedString128Bytes tin, byte mucDo, RpcParams p = default)
            => CongTran.NhanSuKien((CongTran.SuKien)loai, tin.ToString(), mucDo);

        [Rpc(SendTo.ClientsAndHost)]
        void ThanhTichRpc(CongTran.Bang bang, sbyte thang, FixedString128Bytes lyDo)
            => CongTran.NhanKetQua(bang.dong, thang, lyDo.ToString());

        [Rpc(SendTo.NotServer)]
        void DonDanRpc() => QuanLyDan.I?.XoaHet();

        [Rpc(SendTo.SpecifiedInParams)]
        void ThongBaoRpc(FixedString128Bytes tin, RpcParams p = default) => GiaoDien.I?.ThongBao(tin.ToString());
    }
}
