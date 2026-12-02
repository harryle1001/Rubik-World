using System.Collections.Generic;
using Unity.Collections;
using Unity.Netcode;
using UnityEngine;

namespace PhaoHam
{
    /// <summary>Luật trận (chạy trên máy chủ): 2 đội, không hồi sinh, thắng bằng hạ hết đối thủ,
    /// chiếm vùng giữa đủ 100 điểm, hoặc còn nhiều máu hơn khi hết 618 giây.</summary>
    public class TranDau : NetworkBehaviour
    {
        public static TranDau I;
        public const float BanKinhChiem = 260, NghiSauTran = 16;
        public static float ThoiGianTran = 618;

        public NetworkVariable<byte> trangThai = new(0);      // 0 đếm ngược · 1 đang đánh · 2 kết thúc
        public NetworkVariable<float> dongHo = new(0);
        public NetworkVariable<float> chiem = new(0);          // +100 đội Xanh, −100 đội Đỏ
        public NetworkVariable<sbyte> doiThang = new(-1);

        class ThongKe { public float satThuong; public int ha; public ulong chu; public bool nguoi; public string ten; }
        readonly Dictionary<ulong, ThongTinNguoiChoi> nguoi = new();
        readonly Dictionary<ulong, byte> doiCua = new();
        readonly Dictionary<ShipNet, ThongKe> tk = new();
        int[] soTauDoi = new int[2];

        public override void OnNetworkSpawn()
        {
            I = this;
            if (!IsServer) return;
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

        void Vao(ulong id)
        {
            if (nguoi.ContainsKey(id)) return;
            if (!Mang.ThongTin.TryGetValue(id, out var t)) t = new ThongTinNguoiChoi { ten = "Thuyền trưởng " + id };
            nguoi[id] = t;
            // vào đội ít người hơn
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
                if (!s.laBotNV.Value && s.OwnerClientId == id && s.IsSpawned) s.NetworkObject.Despawn(true);
        }

        void BatDauVong()
        {
            foreach (var s in ShipNet.TatCa.ToArray()) if (s.IsSpawned) s.NetworkObject.Despawn(true);
            tk.Clear(); soTauDoi = new int[2];
            trangThai.Value = 0; dongHo.Value = Mang.DemNguoc; chiem.Value = 0; doiThang.Value = -1;
            foreach (var kv in nguoi) TaoTau(kv.Value, doiCua[kv.Key], kv.Key, false);
            Debug.Log("[PH] VÒNG MỚI — đếm ngược");
        }

        static readonly string[] TenBot = { "Hải Âu", "Bạch Đằng", "Sóng Thần", "Rạn San Hô", "Mũi Né", "Côn Lôn", "Hòn Khoai", "Vân Đồn", "Cửa Việt", "Ghềnh Ráng" };

        void TaoTau(ThongTinNguoiChoi t, byte doi, ulong chu, bool bot)
        {
            int i = soTauDoi[doi]++;
            float x = (i % 2 == 0 ? 1 : -1) * ((i + 1) / 2) * 110f;
            float z = doi == 0 ? -1000 : 1000;
            var go = Instantiate(Mang.I.prefabTau, new Vector3(x, 0, z), Quaternion.Euler(0, doi == 0 ? 0 : 180, 0));
            var s = go.GetComponent<ShipNet>();
            s.lop.Value = (byte)t.lop; s.doi.Value = doi; s.goiCap.Value = t.goi;
            s.ten.Value = new FixedString64Bytes(t.ten);
            s.laBotNV.Value = bot; s.tuLai = bot || t.tuLai;
            if (bot) s.NetworkObject.Spawn(true); else s.NetworkObject.SpawnWithOwnership(chu, true);
            tk[s] = new ThongKe { chu = chu, nguoi = !bot, ten = t.ten };
        }

        void LapBot()
        {
            int nguoiDoi0 = soTauDoi[0], nguoiDoi1 = soTauDoi[1];
            int co = Mathf.Max(Mang.SoTauMoiDoi, Mathf.Max(nguoiDoi0, nguoiDoi1));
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
            float dt = Time.deltaTime;
            dongHo.Value = Mathf.Max(0, dongHo.Value - dt);
            switch (trangThai.Value)
            {
                case 0:
                    if (dongHo.Value <= 0)
                    {
                        LapBot();
                        trangThai.Value = 1; dongHo.Value = ThoiGianTran;
                        Debug.Log($"[PH] BẮT ĐẦU TRẬN: {ShipNet.TatCa.Count} tàu");
                    }
                    break;
                case 1: Danh(dt); break;
                case 2:
                    if (dongHo.Value <= 0) BatDauVong();
                    break;
            }
        }

        void Danh(float dt)
        {
            int[] song = new int[2], trongVung = new int[2];
            float[] mau = new float[2];
            foreach (var s in ShipNet.TatCa)
            {
                if (s.chim.Value) continue;
                song[s.doi.Value]++;
                mau[s.doi.Value] += s.hp.Value / Mathf.Max(1, s.S.hp);
                var p = s.transform.position; p.y = 0;
                if (p.magnitude < BanKinhChiem) trongVung[s.doi.Value]++;
            }
            // chiếm vùng: chỉ một đội trong vòng thì điểm chạy, có cả hai đội thì đứng yên
            if (trongVung[0] > 0 && trongVung[1] == 0) chiem.Value = Mathf.Min(100, chiem.Value + 1.618f * Mathf.Min(trongVung[0], 3) * dt);
            else if (trongVung[1] > 0 && trongVung[0] == 0) chiem.Value = Mathf.Max(-100, chiem.Value - 1.618f * Mathf.Min(trongVung[1], 3) * dt);

            if (song[0] == 0 || song[1] == 0) KetThuc((sbyte)(song[0] == 0 ? 1 : 0), "Hạ toàn bộ hạm đội địch");
            else if (chiem.Value >= 100) KetThuc(0, "Chiếm vùng biển giữa");
            else if (chiem.Value <= -100) KetThuc(1, "Chiếm vùng biển giữa");
            else if (dongHo.Value <= 0) KetThuc((sbyte)(mau[0] >= mau[1] ? 0 : 1), "Hết giờ — còn nhiều máu hơn");
        }

        void KetThuc(sbyte thang, string lyDo)
        {
            trangThai.Value = 2; dongHo.Value = NghiSauTran; doiThang.Value = thang;
            Debug.Log($"[PH] KẾT THÚC: đội {(thang == 0 ? "Xanh" : "Đỏ")} thắng — {lyDo}");
            foreach (var kv in tk)
            {
                var s = kv.Key; var t = kv.Value;
                if (!t.nguoi || s == null) continue;
                bool win = s.doi.Value == thang;
                int xp = Mathf.RoundToInt(100 + t.satThuong / 26f + t.ha * 260 + (win ? 420 : 0));
                Debug.Log($"[PH] thưởng {t.ten}: {t.satThuong:F0} sát thương, hạ {t.ha}, +{xp} XP");
                ThuongRpc(win, lyDo, Mathf.RoundToInt(t.satThuong), t.ha, xp, RpcTarget.Single(t.chu, RpcTargetUse.Temp));
            }
        }

        public void GhiSatThuong(ShipNet ai, float dmg)
        {
            if (ai != null && tk.TryGetValue(ai, out var t)) t.satThuong += dmg;
        }

        public void GhiChim(ShipNet ai, ShipNet nanNhan)
        {
            if (ai != null && tk.TryGetValue(ai, out var t) && ai.doi.Value != nanNhan.doi.Value) t.ha++;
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
        void ThuongRpc(bool thang, FixedString128Bytes lyDo, int satThuong, int ha, int xp, RpcParams p = default)
        {
            Game.I.HoSo.CongXp(xp);
            Debug.Log($"[PH] CLIENT nhận thưởng +{xp} XP ({(thang ? "thắng" : "thua")})");
            GiaoDien.I?.KetQua(thang, lyDo.ToString(), satThuong, ha, xp);
        }

        [Rpc(SendTo.SpecifiedInParams)]
        void ThongBaoRpc(FixedString128Bytes tin, RpcParams p = default) => GiaoDien.I?.ThongBao(tin.ToString());
    }
}
